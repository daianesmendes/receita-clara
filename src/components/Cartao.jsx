import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import Pilula from './Pilula'
import { PERIODOS, periodoDe, ordemDoDia, comPreposicao, fraseDoRemedio, ritmo } from '../lib/horarios'
import { buscarNaFarmaciaPopular, fonteFarmaciaPopular } from '../lib/farmaciaPopular'
import { falar, pararFala, falaDisponivel } from '../lib/fala'
import { linkDoCartao, QUEM_CONFERIU } from '../lib/compartilhar'
import { gerarLembretes } from '../lib/calendario'

export default function Cartao({ medicamentos, compartilhado, conferidoPor, demonstracao, onNova, onEditar, onMeMostra, onConferirRecebido }) {
  const [falando, setFalando] = useState(null)
  const [mostrarQr, setMostrarQr] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [hoje] = useState(() => new Date().toLocaleDateString('pt-BR'))

  useEffect(() => pararFala, [])

  // Agrupa as doses por período do dia (manhã, almoço…).
  const porPeriodo = useMemo(() => {
    const grupos = PERIODOS.map((p) => ({ ...p, doses: [] }))
    medicamentos.forEach((m) => {
      if (m.se_necessario) return
      m.horarios.forEach((h) => grupos.find((g) => g.id === periodoDe(h).id).doses.push({ hora: h, med: m }))
    })
    grupos.forEach((g) => g.doses.sort((a, b) => ordemDoDia(a.hora) - ordemDoDia(b.hora)))
    return grupos.filter((g) => g.doses.length)
  }, [medicamentos])

  const quandoPrecisar = medicamentos.filter((m) => m.se_necessario)
  const link = useMemo(() => linkDoCartao(medicamentos, { conferidoPor, demonstracao }), [medicamentos, conferidoPor, demonstracao])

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
    const partes = ['Seus remédios.']
    porPeriodo.forEach((g) => {
      partes.push(`${g.rotulo}:`)
      g.doses.forEach(({ hora, med }) => partes.push(`${comPreposicao(hora)}, ${med.quantidade_por_dose || ''} de ${med.nome}${ritmo(med) ? `, ${ritmo(med)}` : ''}.`))
    })
    if (quandoPrecisar.length) partes.push(`Só quando precisar: ${quandoPrecisar.map((m) => m.nome).join(', ')}.`)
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

  return (
    <section className="cartao-pagina">
      {compartilhado && (
        <div className="alerta alerta-info nao-imprimir">
          💌 Alguém compartilhou este cartão de remédios com você. Toque em <strong>🔊 Ouvir tudo</strong> para escutar.
          {!conferidoPor && (
            <div className="acoes" style={{ marginTop: 10 }}>
              <button className="botao botao-primario" onClick={onConferirRecebido}>
                👩‍⚕️ Sou profissional de saúde: conferir agora
              </button>
            </div>
          )}
        </div>
      )}

      <div className="barra nao-imprimir">
        {falaDisponivel && (
          <button className="botao botao-primario" onClick={() => tocar('tudo', textoCompleto())}>
            {falando === 'tudo' ? '⏹️ Parar' : '🔊 Ouvir tudo'}
          </button>
        )}
        <button className="botao" onClick={() => window.print()}>🖨️ Imprimir cartão</button>
        <button className="botao" onClick={() => setMostrarQr(true)}>📱 Enviar para a família</button>
        <button className="botao" onClick={() => gerarLembretes(medicamentos)}>⏰ Lembretes no celular</button>
      </div>

      <article className="cartao" aria-label="Cartão de remédios">
        <header className="cartao-topo">
          <h1>Meus remédios</h1>
          <p className="pequeno">Feito em {hoje} com o Receita Clara</p>
          <div>
            {conferidoPor ? (
              <span className="selo-conferido ok">✅ Conferido por {QUEM_CONFERIU[conferidoPor]}</span>
            ) : (
              <span className="selo-conferido pendente">⚠️ Ainda não conferido: mostre este cartão ao farmacêutico</span>
            )}
            {demonstracao && (
              <span className="selo-conferido mostra">
                {demonstracao.acertou
                  ? `🙋 Mostrou como vai tomar${demonstracao.tentativas > 1 ? ` (${demonstracao.tentativas}ª tentativa)` : ''}`
                  : '🙋 Ainda com dúvidas: rever com a equipe de saúde'}
              </span>
            )}
          </div>
        </header>

        <div className="linha-do-dia">
          {porPeriodo.map((g) => (
            <div key={g.id} className={`periodo periodo-${g.id}`}>
              <div className="periodo-titulo">
                <span className="periodo-icone" aria-hidden>{g.icone}</span>
                <span>{g.rotulo}</span>
              </div>
              <ul>
                {g.doses.map(({ hora, med }, i) => (
                  <li key={i} className="dose">
                    <Pilula forma={med.forma} cor={med.cor} tamanho={44} />
                    <div>
                      <span className="dose-hora">{hora}</span>
                      <span className="dose-nome">{med.nome} {med.dosagem && <small>{med.dosagem}</small>}</span>
                      <span className="dose-qtd">{med.quantidade_por_dose}</span>
                      {ritmo(med) && <span className="dose-ritmo">📅 {ritmo(med)}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {quandoPrecisar.length > 0 && (
            <div className="periodo periodo-sos">
              <div className="periodo-titulo"><span className="periodo-icone" aria-hidden>🆘</span><span>Só quando precisar</span></div>
              <ul>
                {quandoPrecisar.map((med) => (
                  <li key={med.id} className="dose">
                    <Pilula forma={med.forma} cor={med.cor} tamanho={44} />
                    <div>
                      <span className="dose-nome">{med.nome} {med.dosagem && <small>{med.dosagem}</small>}</span>
                      <span className="dose-qtd">{med.quantidade_por_dose}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <h2 className="titulo-secao">Cada remédio, explicado</h2>
        <div className="explicacoes">
          {medicamentos.map((med) => {
            const sus = buscarNaFarmaciaPopular(med)
            const frase = fraseDoRemedio(med)
            return (
              <div key={med.id} className="explicacao" style={{ '--cor': med.cor }}>
                <Pilula forma={med.forma} cor={med.cor} tamanho={48} />
                <div className="explicacao-texto">
                  <h3>{med.nome} {med.dosagem && <small>{med.dosagem}</small>}</h3>
                  <p>{frase}</p>
                  {sus && (
                    <p className="selo-sus" title={fonteFarmaciaPopular.aviso}>
                      💚 <strong>Pode ser gratuito:</strong> este remédio está na lista da Farmácia Popular ({sus.indicacao}),
                      consultada em dezembro de 2026. Pergunte na farmácia credenciada ou na UBS se há estoque.
                      Leve a receita e um documento com CPF.
                    </p>
                  )}
                </div>
                {falaDisponivel && (
                  <button className="botao-ouvir nao-imprimir" aria-label={`Ouvir explicação de ${med.nome}`} onClick={() => tocar(med.id, frase)}>
                    {falando === med.id ? '⏹️' : '🔊'}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <div className="qr-impresso">
          <QRCodeSVG value={link} size={120} level="L" marginSize={1} />
          <p>
            <strong>📱 Aponte a câmera do celular aqui</strong> para ver este cartão e ouvir a orientação em voz alta.
            Serve para a família e para o farmacêutico conferir.
          </p>
        </div>

        <footer className="aviso-medico">
          ⚕️ Este cartão organiza o que está escrito na sua receita. <strong>Ele não substitui o médico, o farmacêutico
          nem a bula.</strong> Em caso de dúvida, mal-estar ou reação diferente, procure o posto de saúde. Emergência: ligue 192 (SAMU).
        </footer>
      </article>

      <div className="barra nao-imprimir">
        {!compartilhado && !demonstracao && <button className="botao botao-primario" onClick={onMeMostra}>🙋 Fazer o Me Mostra</button>}
        {!compartilhado && <button className="botao" onClick={onEditar}>✏️ Corrigir remédios</button>}
        <button className="botao" onClick={onNova}>📄 {compartilhado ? 'Criar meu próprio cartão' : 'Ler outra receita'}</button>
      </div>

      <p className="pequeno fonte nao-imprimir">{fonteFarmaciaPopular.fonte} {fonteFarmaciaPopular.aviso}</p>

      {mostrarQr && (
        <div className="modal-fundo nao-imprimir" onClick={() => setMostrarQr(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-qr" onClick={(e) => e.stopPropagation()}>
            <h2 id="titulo-qr">Envie para quem cuida de você</h2>
            <p>A pessoa aponta a câmera do celular para o código e vê o mesmo cartão. Nada fica salvo em servidor: tudo está dentro do link.</p>
            <div className="qr"><QRCodeSVG value={link} size={240} level="L" marginSize={2} /></div>
            <div className="acoes">
              <button className="botao botao-primario" onClick={copiar}>{copiado ? '✅ Link copiado' : '🔗 Copiar link'}</button>
              <a className="botao" href={`https://wa.me/?text=${encodeURIComponent('Meu cartão de remédios: ' + link)}`} target="_blank" rel="noreferrer">💬 WhatsApp</a>
              <button className="botao" onClick={() => setMostrarQr(false)}>Fechar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
