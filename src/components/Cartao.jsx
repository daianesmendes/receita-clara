import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Pilula from './Pilula'
import Icone from './Icone'
import Quantidade from './Quantidade'
import Simbolo from './Simbolo'
import { simboloDe } from '../lib/simbolos'
import { tabelaDeMarcar, emBlocos } from '../lib/marcar'
import { descreverRemedio } from '../lib/cores'
import { PERIODOS, periodoDe, ordemDoDia, comPreposicao, fraseDoRemedio, ritmo, horaCurta, nomeComDose } from '../lib/horarios'
import { contaDaReceita, dadosFaltando, unidadeDoTexto } from '../lib/contaReceita'
import { buscarNaFarmaciaPopular, fonteFarmaciaPopular, dosesDoPrograma } from '../lib/farmaciaPopular'
import { falar, pararFala, falaDisponivel } from '../lib/fala'
import { linkDoCartao, QUEM_CONFERIU } from '../lib/compartilhar'
import { gerarLembretes } from '../lib/calendario'

const horaPadrao = (p) => p.referencia

// Linha de um remédio dentro de um momento: "1 comprimido, depois de comer" (+ hora real se não for a do momento).
function detalhe(med, hora, periodo) {
  const partes = [med.quantidade_por_dose || '']
  if (hora && hora !== horaPadrao(periodo)) partes.push(`às ${horaCurta(hora)}`)
  if (med.instrucoes && med.instrucoes !== med.quantidade_por_dose) partes.push(med.instrucoes.replace(/\.$/, ''))
  const r = ritmo(med)
  if (r) partes.push(r)
  return partes.filter(Boolean).join(', ')
}

// "Até quando tomar": nunca inventa duração; usa a conta da receita só quando ela fecha.
function ateQuando(med) {
  const nome = med.nome
  if (med.se_necessario) return { icone: 'sos', titulo: `${nome}, só quando precisar`, texto: med.instrucoes || 'Sem hora certa. Siga o que o médico explicou.' }
  if (med.uso_continuo) return { icone: 'sempre', titulo: `${nome}, uso contínuo`, texto: 'Todos os dias. Não pare sem falar com o médico.' }
  if (dadosFaltando(med).includes('por quantos dias') || med.perguntar_farmacia) {
    return { icone: 'calendario', numero: '?', titulo: `${nome}, confirmar na farmácia`, texto: 'A receita não diz por quantos dias.' }
  }
  const conta = contaDaReceita(med)
  const dias = `${med.duracao_dias} ${med.duracao_dias === 1 ? 'dia' : 'dias'}`
  if (conta?.bate) {
    const unidade = unidadeDoTexto(med.quantidade_por_dose) || med.forma
    const nomeUnidade = { comprimido: 'comprimidos', capsula: 'cápsulas', sache: 'sachês' }[unidade] || ''
    return { icone: 'calendario', numero: med.duracao_dias, titulo: `${nome}, ${dias}`, texto: `São ${med.quantidade_receitada} ${nomeUnidade}. Tome até acabar.` }
  }
  return { icone: 'calendario', numero: med.duracao_dias, titulo: `${nome}, ${dias}`, texto: conta ? 'A quantidade da receita não bate com a conta: confirme na farmácia.' : `Durante ${dias}.` }
}

export default function Cartao({ medicamentos, compartilhado, conferidoPor, demonstracao, rotina, onNova, onEditar, onMeMostra, onConferirRecebido }) {
  const [falando, setFalando] = useState(null)
  const [mostrarQr, setMostrarQr] = useState(false)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => pararFala, [])

  // Agrupa as doses pelos seis momentos do dia.
  const momentos = useMemo(() => {
    const grupos = PERIODOS.map((p) => ({ ...p, doses: [] }))
    medicamentos.forEach((m) => {
      if (m.se_necessario) return
      m.horarios.forEach((h) => grupos.find((g) => g.id === periodoDe(h).id).doses.push({ hora: h, med: m }))
    })
    grupos.forEach((g) => g.doses.sort((a, b) => ordemDoDia(a.hora) - ordemDoDia(b.hora)))
    return grupos.filter((g) => g.doses.length)
  }, [medicamentos])

  const quandoPrecisar = medicamentos.filter((m) => m.se_necessario)
  const comTabela = medicamentos.map((m) => ({ med: m, tabela: tabelaDeMarcar(m) })).filter((x) => x.tabela)
  const link = useMemo(() => linkDoCartao(medicamentos, { conferidoPor, demonstracao, rotina }), [medicamentos, conferidoPor, demonstracao, rotina])

  const tocar = (chave, texto) => {
    if (falando === chave) {
      pararFala()
      setFalando(null)
      return
    }
    setFalando(chave)
    falar(texto, () => setFalando(null))
  }

  const textoCompleto = () => {
    const partes = ['Seus remédios do dia.']
    momentos.forEach((g) => {
      partes.push(`${g.rotulo}.`)
      g.doses.forEach(({ hora, med }) => {
        // "Às 6 da manhã, Amoxicilina, a cápsula branca: 1 cápsula." Sem quantidade na receita, não inventa.
        const desc = med.cor_real ? descreverRemedio(med) : ''
        const quando = comPreposicao(hora)
        const qtd = med.quantidade_por_dose?.trim()
        const simb = simboloDe(medicamentos, med)
        partes.push(`${quando.charAt(0).toUpperCase()}${quando.slice(1)}, ${med.nome}${desc ? `, ${desc}` : ''}${simb ? `, símbolo ${simb.nome}` : ''}${qtd ? `: ${qtd}` : ''}${ritmo(med) ? `, ${ritmo(med)}` : ''}.`)
      })
    })
    if (quandoPrecisar.length) partes.push(`Só quando precisar: ${quandoPrecisar.map((m) => m.nome).join(', ')}.`)
    partes.push('Até quando tomar.')
    medicamentos.forEach((m) => {
      const a = ateQuando(m)
      const texto = a.texto.trim().replace(/\.?$/, '.')
      partes.push(`${a.titulo}. ${texto.charAt(0).toUpperCase()}${texto.slice(1)}`)
    })
    if (comTabela.length) partes.push('No papel, marque um X num quadradinho cada vez que tomar. Quando acabarem os quadradinhos, acabou o remédio.')
    partes.push('Em caso de dúvida, fale com o farmacêutico ou com o posto de saúde.')
    return partes.join(' ')
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      window.prompt('Copie o link:', link)
    }
  }

  const rodape = [
    conferidoPor ? `Conferido com a receita por ${QUEM_CONFERIU[conferidoPor]}.` : 'Ainda não conferido: mostre este cartão ao farmacêutico.',
    demonstracao && (demonstracao.acertou ? 'A pessoa mostrou como vai tomar.' : 'A pessoa ainda teve dúvidas: rever com a equipe de saúde.'),
    'Este cartão não substitui a receita nem a orientação médica ou farmacêutica. Emergência: 192 (SAMU).',
  ].filter(Boolean).join(' ')

  return (
    <section className="ct-pagina">
      {compartilhado && (
        <div className="ct-aviso nao-imprimir">
          <p>Cartão de remédios. Toque em "Ouvir o cartão" para escutar.</p>
          {!conferidoPor && (
            <button type="button" className="botao botao-primario" onClick={onConferirRecebido}>Sou profissional de saúde: conferir agora</button>
          )}
        </div>
      )}

      {/* Quem monta o cartão é o profissional: o principal é imprimir.
          Quem abre pelo link ou pelo QR code (a própria pessoa, no celular dela) recebe "Ouvir o cartão" como principal. */}
      <div className="ct-barra nao-imprimir">
        {compartilhado ? (
          <>
            {falaDisponivel && (
              <button type="button" className="botao botao-primario" onClick={() => tocar('tudo', textoCompleto())}>
                <Icone nome="som" tamanho={26} /> {falando === 'tudo' ? 'Parar' : 'Ouvir o cartão'}
              </button>
            )}
            <div className="ct-links">
              <button type="button" className="link" onClick={() => window.print()}>Imprimir</button>
              <button type="button" className="link" onClick={() => gerarLembretes(medicamentos)}>Lembretes no celular</button>
            </div>
          </>
        ) : (
          <>
            <button type="button" className="botao botao-primario" onClick={() => window.print()}>
              <Icone nome="impressora" tamanho={26} /> Imprimir cartão
            </button>
            <div className="ct-links">
              {falaDisponivel && (
                <button type="button" className="link" onClick={() => tocar('tudo', textoCompleto())}>
                  <Icone nome="som" tamanho={22} /> {falando === 'tudo' ? 'Parar' : 'Ouvir'}
                </button>
              )}
              <button type="button" className="link" onClick={() => setMostrarQr(true)}>Enviar para o celular da pessoa</button>
              <button type="button" className="link" onClick={() => gerarLembretes(medicamentos)}>Lembretes no celular</button>
            </div>
          </>
        )}
      </div>

      <article className="ct" aria-label="Cartão de remédios">
        <h1>Meus remédios do dia</h1>

        {momentos.map((g) => (
          <div key={g.id} className="ct-linha">
            <div className="ct-momento">
              <Icone nome={g.id} tamanho={44} />
              <div>
                <div className="ct-hora">{g.hora}</div>
                <div className="ct-rotulo">{g.rotulo}</div>
              </div>
            </div>
            <div className="ct-doses">
              {g.doses.map(({ hora, med }, i) => (
                <div key={i} className="ct-dose">
                  <span className="ct-desenhos">
                    <Simbolo medicamentos={medicamentos} med={med} tamanho={24} />
                    <Quantidade med={med} tamanho={44} />
                  </span>
                  <div><strong>{med.nome}</strong><br />{detalhe(med, hora, g)}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
        {quandoPrecisar.length > 0 && (
          <div className="ct-linha">
            <div className="ct-momento">
              <Icone nome="sos" tamanho={44} />
              <div><div className="ct-rotulo ct-rotulo-forte">Só quando precisar</div></div>
            </div>
            <div className="ct-doses">
              {quandoPrecisar.map((med) => (
                <div key={med.id} className="ct-dose">
                  <span className="ct-desenhos">
                    <Simbolo medicamentos={medicamentos} med={med} tamanho={24} />
                    <Quantidade med={med} tamanho={44} />
                  </span>
                  <div><strong>{med.nome}</strong><br />{detalhe(med)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="ct-fim">
          <div className="ct-ate">
            <h2>Até quando tomar</h2>
            {medicamentos.map((med) => {
              const a = ateQuando(med)
              return (
                <div key={med.id} className="ct-dose">
                  <Simbolo medicamentos={medicamentos} med={med} tamanho={26} />
                  <Pilula forma={med.forma} formato={med.formato} cor={med.cor} tamanho={36} />
                  <span className="ct-ate-sinal" aria-hidden="true">
                    <Icone nome={a.icone} tamanho={30} />
                    {a.numero && <b>{a.numero}</b>}
                  </span>
                  <div><strong>{a.titulo}</strong><br />{a.texto}</div>
                </div>
              )
            })}
          </div>
          <div className="ct-qr">
            <QRCodeSVG value={link} size={172} level="L" marginSize={1} title="QR code do cartão" />
            <p>Aponte a câmera para ouvir este cartão.</p>
          </div>
        </div>
        <p className="ct-rodape">{rodape}</p>
      </article>

      <article className="ct ct-anexo" aria-label="Tabela para marcar e etiquetas">
        {comTabela.length > 0 && (
          <section className="ct-marcar">
            <h2><Icone nome="check" tamanho={34} /> Marque um X cada vez que tomar</h2>
            <p className="ct-anexo-dica">Um quadradinho por vez. Quando acabarem os quadradinhos, acabou o remédio.</p>
            {comTabela.map(({ med, tabela }) => (
              <div key={med.id} className="ct-marcar-remedio">
                <div className="ct-marcar-nome">
                  <Simbolo medicamentos={medicamentos} med={med} tamanho={32} />
                  <Quantidade med={med} tamanho={36} />
                  <strong>{nomeComDose(med)}</strong>
                </div>
                {emBlocos(tabela.dias).map((bloco, b) => (
                  <table key={b} className="ct-marcar-tabela">
                    <thead>
                      <tr>
                        <th scope="col"><span className="visualmente-oculto">Hora</span></th>
                        {bloco.map((d) => <th key={d} scope="col">{d}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {tabela.linhas.map(({ hora, periodo }) => (
                        <tr key={hora}>
                          <th scope="row">
                            <span className="ct-marcar-hora"><Icone nome={periodo.id} tamanho={26} /> {horaCurta(hora)}</span>
                          </th>
                          {bloco.map((d) => <td key={d}><span className="ct-quadrado" aria-label={`Dia ${d}, ${horaCurta(hora)}`} /></td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
              </div>
            ))}
          </section>
        )}

        <section className="ct-etiquetas">
          <h2><Icone nome="tesoura" tamanho={34} /> Recorte e cole na caixa de cada remédio</h2>
          <p className="ct-anexo-dica">
            <strong>Para quem entrega o remédio:</strong> cole cada etiqueta na caixa do remédio certo, ou no porta-comprimidos.
            O símbolo é o mesmo do cartão. Assim a própria caixa mostra quando tomar. Quando vier caixa nova, a farmácia lê o
            QR code do cartão e imprime as etiquetas de novo.
          </p>
          <div className="ct-etiquetas-grade">
            {medicamentos.map((med) => (
              <div key={med.id} className="ct-etiqueta">
                <div className="ct-etq-topo">
                  <Simbolo medicamentos={medicamentos} med={med} tamanho={52} />
                  <Quantidade med={med} tamanho={34} />
                  <strong>{nomeComDose(med)}</strong>
                </div>
                <div className="ct-etq-horas">
                  {med.se_necessario ? (
                    <span><Icone nome="sos" tamanho={30} /> Só se precisar</span>
                  ) : (
                    [...med.horarios].sort((a, b) => ordemDoDia(a) - ordemDoDia(b)).map((h) => (
                      <span key={h}><Icone nome={periodoDe(h).id} tamanho={30} /> {horaCurta(h)}</span>
                    ))
                  )}
                </div>
                <div className="ct-etq-fim">
                  {med.uso_continuo ? (
                    <span><Icone nome="sempre" tamanho={26} /> Todo dia</span>
                  ) : med.duracao_dias && !med.se_necessario ? (
                    <span><Icone nome="calendario" tamanho={26} /> {med.duracao_dias} {med.duracao_dias === 1 ? 'dia' : 'dias'}</span>
                  ) : null}
                  {ritmo(med) && <span>{ritmo(med)}</span>}
                </div>
              </div>
            ))}
          </div>
        </section>
      </article>

      <section className="ct-extra nao-imprimir">
        <h2>Cada remédio, explicado</h2>
        <ul>
          {medicamentos.map((med) => {
            const sus = buscarNaFarmaciaPopular(med)
            const frase = fraseDoRemedio(med)
            return (
              <li key={med.id}>
                <Pilula forma={med.forma} formato={med.formato} cor={med.cor} tamanho={44} />
                <div>
                  <h3>{nomeComDose(med)}</h3>
                  <p>{frase}</p>
                  {sus && (
                    <p className="ct-gratis">
                      {sus.dose === 'diferente' ? (
                        <>
                          <strong>Farmácia Popular:</strong> o princípio ativo está no programa ({sus.item.indicacao}),
                          mas o programa só tem {dosesDoPrograma(sus.item)}. Esta receita pede {med.dosagem}: confirme com o
                          farmacêutico.
                        </>
                      ) : (
                        <>
                          <strong>Pode ser gratuito:</strong> {sus.dose === 'confere' ? 'este remédio, nesta dosagem, está' : 'o princípio ativo está'} no
                          elenco da Farmácia Popular ({sus.item.indicacao}), atualizado em {fonteFarmaciaPopular.atualizadoEm}.
                          {sus.dose === 'sem-dose' && ' Confira a dosagem.'} Pergunte na farmácia credenciada se há estoque. Leve a
                          receita e um documento com CPF.
                        </>
                      )}
                    </p>
                  )}
                </div>
                {falaDisponivel && (
                  <button type="button" className="mm-som" aria-label={falando === med.id ? 'Parar' : `Ouvir a explicação de ${med.nome}`}
                    onClick={() => tocar(med.id, frase)}>
                    <Icone nome="som" tamanho={24} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        <div className="ct-links">
          {!compartilhado && !demonstracao && <button type="button" className="botao botao-primario" onClick={onMeMostra}>Fazer o Me Mostra</button>}
          {!compartilhado && <button type="button" className="link" onClick={onEditar}>Corrigir remédios</button>}
          <button type="button" className="link" onClick={onNova}>{compartilhado ? 'Criar meu próprio cartão' : 'Ler outra receita'}</button>
        </div>
        <p className="cf-conta">
          {fonteFarmaciaPopular.fonte} {fonteFarmaciaPopular.aviso}{' '}
          <a href={fonteFarmaciaPopular.url} target="_blank" rel="noreferrer">Ver o elenco oficial</a>
        </p>
      </section>

      {mostrarQr && (
        <div className="modal-fundo nao-imprimir" onClick={() => setMostrarQr(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-qr" onClick={(e) => e.stopPropagation()}>
            <h2 id="titulo-qr">Envie para o celular da pessoa</h2>
            <p>
              Mande o link pelo WhatsApp da própria pessoa: ao abrir, ela toca no botão grande "Ouvir o cartão" e escuta
              tudo, sem precisar ler e sem depender de ninguém. Se ela não tem celular, o papel impresso já basta. Nada fica
              salvo em servidor: tudo está dentro do link.
            </p>
            <div className="qr"><QRCodeSVG value={link} size={240} level="L" marginSize={2} /></div>
            <div className="acoes">
              <button type="button" className="botao botao-primario" onClick={copiar}>{copiado ? 'Link copiado' : 'Copiar link'}</button>
              <a className="botao" href={`https://wa.me/?text=${encodeURIComponent('Meu cartão de remédios: ' + link)}`} target="_blank" rel="noreferrer">WhatsApp</a>
              <button type="button" className="botao" onClick={() => setMostrarQr(false)}>Fechar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
