import { useState } from 'react'
import Pilula from './Pilula'
import Simbolo from './Simbolo'
import Icone from './Icone'
import { corDoIndice, gerarId, CORES_REAIS, nomeDaCor } from '../lib/cores'
import { ROTINA_PADRAO, ajustarARotina, rotinaEmOrdem, ordemDoDia, DIAS_SEMANA, fraseDoRemedio, horaCurta, ritmo, nomeComDose } from '../lib/horarios'
import { contaDaReceita, dadosFaltando } from '../lib/contaReceita'
import { falar, falaDisponivel } from '../lib/fala'

const FORMAS = [
  ['comprimido', 'Comprimido'], ['capsula', 'Cápsula'], ['gotas', 'Gotas'], ['xarope', 'Xarope / líquido'],
  ['inalador', 'Bombinha'], ['spray_nasal', 'Spray nasal'], ['colirio', 'Colírio'], ['injecao', 'Injeção'],
  ['pomada', 'Pomada / creme'], ['sache', 'Sachê / pó'], ['outro', 'Outro'],
]

const UNIDADES = [
  ['', '—'], ['comprimido', 'comprimidos'], ['capsula', 'cápsulas'], ['sache', 'sachês'], ['frasco', 'frascos'],
  ['caixa', 'caixas'], ['ampola', 'ampolas'], ['bisnaga', 'bisnagas'], ['ml', 'mL'], ['outro', 'outro'],
]

const ROTINA_CAMPOS = [['acordar', 'Acorda'], ['cafe', 'Café da manhã'], ['almoco', 'Almoço'], ['janta', 'Janta'], ['cama', 'Dorme']]

const QUEM = [
  ['farmaceutico', 'Farmacêutico'], ['agente', 'Agente de saúde ou enfermagem'], ['familiar', 'Familiar ou cuidador'],
  ['proprio', 'A própria pessoa'], ['ninguem', 'Ninguém ainda'],
]

const novoRemedio = (i) => ({
  id: gerarId(), nome: '', principio_ativo: '', dosagem: '', forma: 'comprimido',
  quantidade_por_dose: '1 comprimido', frequencia_texto: '', horarios: ['08:00'], se_necessario: false, intervalo_dias: 1,
  dia_semana: '', uso_continuo: false, duracao_dias: 0, quantidade_receitada: 0, unidade_receitada: '', instrucoes: '',
  confianca: 'alta', motivo_duvida: '', trecho_original: '', cor: corDoIndice(i), manual: true,
})

// "não diz X nem Y": numa frase negativa, a lista termina com "nem".
const juntarNem = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} nem ${l.at(-1)}` : l[0] || '')
const juntar = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || '')
const descreverCor = (m) => nomeDaCor(m.cor) + (m.forma === 'comprimido' ? `, ${m.formato === 'comprido' ? 'comprido' : 'redondo'}` : '')
const primeiraMaiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const semAcento = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '')

// "1 cápsula às 6h, 14h e 22h, por 7 dias"
function Frase({ m }) {
  const qtd = m.quantidade_por_dose?.trim()
  const instr = m.instrucoes?.trim().replace(/\.$/, '')
  const inicio = primeiraMaiuscula(qtd || instr || 'Tomar')
  const extra = qtd && instr && semAcento(instr) !== semAcento(qtd) ? `, ${instr}` : ''
  if (m.se_necessario) {
    return <p className="cf-frase">{inicio} <strong>só quando precisar</strong>{extra}</p>
  }
  const horas = juntar([...m.horarios].sort((a, b) => ordemDoDia(a) - ordemDoDia(b)).map(horaCurta))
  const r = ritmo(m)
  return (
    <p className="cf-frase">
      {inicio}{horas && <> às <strong>{horas}</strong></>}{r && <>, <strong>{r}</strong></>}{extra}
      {m.uso_continuo ? <>, <strong>uso contínuo</strong></> : m.duracao_dias ? <>, por <strong>{m.duracao_dias} {m.duracao_dias === 1 ? 'dia' : 'dias'}</strong></> : null}
    </p>
  )
}

export default function Conferir({ resultado, previa, previaTexto, conferidoInicial, rotina, onRotina, onConfirmar, onVoltar }) {
  const [meds, setMeds] = useState(resultado.medicamentos)
  const [quem, setQuem] = useState(conferidoInicial || '')
  const [abertos, setAbertos] = useState(() => new Set())
  const [ampliada, setAmpliada] = useState(false)
  const [rotinaMudou, setRotinaMudou] = useState(false)
  const [rotinaAberta, setRotinaAberta] = useState(false)
  // A rotina da pessoa mudou: os horários dos remédios acompanham (veja ajustarARotina).
  const mudarRotina = (campo, valor) => {
    if (!valor) return
    const nova = { ...rotina, [campo]: valor }
    setMeds((lista) => ajustarARotina(lista, rotina, nova))
    setRotinaMudou(true)
    onRotina(nova)
  }
  const [desenhando, setDesenhando] = useState(null) // id do remédio com o seletor de desenho aberto

  const alterar = (id, campo, valor) =>
    setMeds((lista) => lista.map((m) => (m.id === id ? { ...m, [campo]: valor } : m)))
  const mudarDesenho = (id, campos) =>
    setMeds((lista) => lista.map((m) => (m.id === id ? { ...m, ...campos, cor_real: true } : m)))
  // Dois remédios com o mesmo desenho: a pessoa não vai conseguir diferenciar pelo cartão.
  const chaveDesenho = (m) => `${m.forma}|${m.forma === 'comprimido' ? m.formato || 'redondo' : ''}|${m.cor}`
  // O aviso aparece uma vez só, no último remédio do grupo.
  const iguais = (m) => {
    const i = meds.indexOf(m)
    const antes = meds.slice(0, i).filter((o) => chaveDesenho(o) === chaveDesenho(m))
    return meds.slice(i + 1).some((o) => chaveDesenho(o) === chaveDesenho(m)) ? [] : antes
  }
  const alternarAberto = (id) =>
    setAbertos((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  const valido = meds.every((m) => m.nome.trim() && (m.se_necessario || m.horarios.length))
  const pendentes = meds.filter((m) => dadosFaltando(m).length && !m.perguntar_farmacia)
  const podeContinuar = quem && meds.length && valido && !pendentes.length

  const continuar = () =>
    onConfirmar(
      meds.map((m) => ({ ...m, horarios: [...m.horarios].sort((a, b) => ordemDoDia(a) - ordemDoDia(b)) })),
      quem === 'ninguem' ? null : quem,
    )

  return (
    <section className="cf">
      {(previa || previaTexto) && (
        <div className="cf-receita">
          {previa ? (
            <>
              <img className="cf-foto" src={previa} alt="Foto da receita enviada" />
              <button type="button" className="link" onClick={() => setAmpliada(true)}>Ampliar a foto</button>
            </>
          ) : (
            <pre className="cf-papel">{previaTexto}</pre>
          )}
        </div>
      )}

      <div className="cf-principal">
        <h1>Confere com a receita?</h1>
        <p className="cf-lead">
          Compare com a {previa ? 'foto' : 'receita'}. Esta etapa é para quem lê bem. Toque no desenho de cada remédio para deixá-lo parecido com o remédio
          de verdade: quem não lê reconhece o remédio pela cor e pelo formato.
        </p>

        {resultado.leitura_reserva && (
          <p className="cf-aviso">
            O serviço principal de leitura não respondeu, então usamos uma IA reserva. Ela erra mais nomes de remédio:
            confira cada um com a {previa ? 'foto' : 'receita'}, com atenção.
          </p>
        )}
        {resultado.modoDemonstracao && (
          <p className="cf-aviso">
            Modo demonstração: o serviço de leitura não respondeu agora, então mostramos uma leitura que a IA já tinha
            feito desta receita de exemplo.
          </p>
        )}
        {!resultado.eh_receita && <p className="cf-aviso">Essa imagem não parece uma receita médica. Tente outra foto.</p>}
        {resultado.eh_receita && resultado.legibilidade !== 'boa' && (
          <p className="cf-aviso">Parte da receita estava difícil de ler. Confira com atenção os remédios com aviso.</p>
        )}
        {resultado.observacoes_gerais && <p className="cf-aviso">{resultado.observacoes_gerais}</p>}

        <div className="cf-rotina">
          {!rotinaAberta ? (
            <div className="cf-rotina-resumo">
              <p>Horários para quem acorda às {horaCurta(rotina.acordar)} e dorme às {horaCurta(rotina.cama)}.</p>
              <button type="button" className="link" aria-expanded="false" onClick={() => setRotinaAberta(true)}>
                Ajustar à rotina da pessoa
              </button>
            </div>
          ) : (
            <fieldset>
              <legend>Rotina da pessoa</legend>
              <p className="cf-conta">
                Se a pessoa acorda, come ou dorme em outra hora, mude aqui: os remédios de tantas em tantas horas começam
                quando ela acorda, e os da refeição acompanham a refeição.
              </p>
              <div className="cf-rotina-campos">
                {ROTINA_CAMPOS.map(([id, rotulo]) => (
                  <label key={id}>
                    {rotulo}
                    <input type="time" step="1800" value={rotina[id]} onChange={(e) => mudarRotina(id, e.target.value)} />
                  </label>
                ))}
              </div>
              {!rotinaEmOrdem(rotina) && (
                <p className="cf-aviso">Confira a rotina: acordar, café, almoço, janta e dormir precisam estar na ordem do dia.</p>
              )}
              {rotinaMudou && rotinaEmOrdem(rotina) && (
                <p className="cf-conta" role="status">
                  Horários ajustados à rotina. Se a receita marca uma hora exata, corrija no remédio.
                </p>
              )}
              <div className="cf-rotina-acoes">
                {JSON.stringify(rotina) !== JSON.stringify(ROTINA_PADRAO) && (
                  <button type="button" className="link" onClick={() => {
                    setMeds((lista) => ajustarARotina(lista, rotina, ROTINA_PADRAO))
                    onRotina(ROTINA_PADRAO)
                    setRotinaMudou(false)
                  }}>Voltar à rotina padrão</button>
                )}
                <button type="button" className="link" aria-expanded="true" onClick={() => setRotinaAberta(false)}
                  disabled={!rotinaEmOrdem(rotina)}>Fechar</button>
              </div>
            </fieldset>
          )}
        </div>

        <ul className="cf-lista">
          {meds.map((m) => {
            const falta = dadosFaltando(m)
            const duvida = !m.manual && m.confianca !== 'alta'
            const forcado = falta.length > 0 || duvida || !m.nome.trim() // falta informação: os campos ficam abertos
            const aberto = forcado || abertos.has(m.id)
            const conta = contaDaReceita(m)
            return (
              <li key={m.id} id={`remedio-${m.id}`}>
                <div className="cf-cabeca">
                  <button type="button" className="cf-desenho-botao" aria-label={`Mudar o desenho de ${m.nome || 'remédio'}`}
                    aria-expanded={desenhando === m.id} onClick={() => setDesenhando(desenhando === m.id ? null : m.id)}>
                    <Pilula forma={m.forma} formato={m.formato} cor={m.cor} tamanho={48} />
                  </button>
                  <Simbolo medicamentos={meds} med={m} tamanho={30} />
                  <h2>{m.nome ? nomeComDose(m) : 'Remédio sem nome'}</h2>
                  <div className="cf-acoes">
                    {falaDisponivel && (
                      <button type="button" className="link" aria-label={`Ouvir ${m.nome}`} onClick={() => falar(fraseDoRemedio(m))}>
                        <Icone nome="som" tamanho={22} /> Ouvir
                      </button>
                    )}
                    <button type="button" className="link" aria-label={`Desenho de ${m.nome || 'remédio'}`} aria-expanded={desenhando === m.id}
                      onClick={() => setDesenhando(desenhando === m.id ? null : m.id)}>
                      Desenho
                    </button>
                    {!forcado && (
                      <button type="button" className="link" aria-label={`${aberto ? 'Fechar' : 'Corrigir'} ${m.nome}`} aria-expanded={aberto}
                        onClick={() => alternarAberto(m.id)}>
                        {aberto ? 'Fechar' : 'Corrigir'}
                      </button>
                    )}
                  </div>
                </div>

                <Frase m={m} />
                {desenhando === m.id && (
                  <fieldset className="cf-desenho">
                    <legend>Como é o remédio de verdade?</legend>
                    <p className="cf-conta">{m.forma === 'comprimido' ? 'Escolha a cor e o formato parecidos' : 'Escolha a cor parecida'} com o que a pessoa tem em casa. O mesmo desenho aparece no Me Mostra e no cartão.</p>
                    <div className="cf-cores">
                      {CORES_REAIS.map(([cor, nome]) => (
                        <button key={cor} type="button" className="cf-cor" aria-label={nome} aria-pressed={m.cor_real && m.cor === cor}
                          style={{ background: cor }} onClick={() => mudarDesenho(m.id, { cor })} />
                      ))}
                    </div>
                    {m.forma === 'comprimido' && (
                      <div className="cf-formatos">
                        {[['redondo', 'Redondo'], ['comprido', 'Comprido']].map(([f, r]) => (
                          <button key={f} type="button" className="cf-formato" aria-pressed={(m.formato || 'redondo') === f}
                            onClick={() => mudarDesenho(m.id, { formato: f })}>
                            <Pilula forma="comprimido" formato={f} cor={m.cor} tamanho={40} /> {r}
                          </button>
                        ))}
                      </div>
                    )}
                    <button type="button" className="botao" onClick={() => setDesenhando(null)}>Pronto</button>
                  </fieldset>
                )}
                {iguais(m).length > 0 && (
                  <p className="cf-aviso">
                    {juntar([...iguais(m), m].map((o) => o.nome || 'o remédio sem nome'))} estão com o mesmo desenho
                    {m.cor_real ? ` (${descreverCor(m)})` : ''}. A pessoa vai precisar diferenciar pela caixa: se puder, mude a cor de um deles.
                  </p>
                )}
                {conta && <p className={conta.bate ? 'cf-conta' : 'cf-aviso'}>{conta.texto}</p>}
                {duvida && m.motivo_duvida && <p className="cf-aviso">A leitura ficou em dúvida: {m.motivo_duvida}</p>}
                {falta.length > 0 && <p className="cf-aviso">A receita não diz {juntarNem(falta)}.</p>}

                {aberto && (
                  <div className="cf-campos">
                    <label>Nome<input value={m.nome} onChange={(e) => alterar(m.id, 'nome', e.target.value)} /></label>
                    <label>Dosagem<input value={m.dosagem} placeholder="ex.: 50 mg" onChange={(e) => alterar(m.id, 'dosagem', e.target.value)} /></label>
                    <label>Tipo
                      <select value={m.forma} onChange={(e) => alterar(m.id, 'forma', e.target.value)}>
                        {FORMAS.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                      </select>
                    </label>
                    <label>Quanto por vez<input value={m.quantidade_por_dose} placeholder="ex.: 1 jato"
                      className={!m.perguntar_farmacia && falta.includes('quanto usar de cada vez') ? 'cf-falta' : undefined}
                      aria-invalid={!m.perguntar_farmacia && falta.includes('quanto usar de cada vez')} onChange={(e) => alterar(m.id, 'quantidade_por_dose', e.target.value)} /></label>

                    <div className="cf-largo cf-linha">
                      <label className="cf-check">
                        <input type="checkbox" checked={m.se_necessario} onChange={(e) => alterar(m.id, 'se_necessario', e.target.checked)} />
                        Só quando precisar (dor, febre…)
                      </label>
                      <label className="cf-check">
                        <input type="checkbox" checked={m.uso_continuo} onChange={(e) => alterar(m.id, 'uso_continuo', e.target.checked)} />
                        Uso contínuo
                      </label>
                    </div>

                    {!m.se_necessario && (
                      <>
                        <fieldset className="cf-largo cf-horarios">
                          <legend>Horários</legend>
                          {m.horarios.map((h, i) => (
                            <span key={i} className="cf-hora">
                              <input type="time" aria-label={`Horário ${i + 1}`} value={h}
                                onChange={(e) => { const n = [...m.horarios]; n[i] = e.target.value; alterar(m.id, 'horarios', n) }} />
                              <button type="button" aria-label={`Tirar o horário ${horaCurta(h)}`}
                                onClick={() => alterar(m.id, 'horarios', m.horarios.filter((_, j) => j !== i))}>×</button>
                            </span>
                          ))}
                          <button type="button" className="link" onClick={() => alterar(m.id, 'horarios', [...m.horarios, '12:00'])}>Mais um horário</button>
                        </fieldset>
                        <label>Com que frequência
                          <select value={[1, 2, 7].includes(m.intervalo_dias || 1) ? m.intervalo_dias || 1 : 'outro'}
                            onChange={(e) => alterar(m.id, 'intervalo_dias', e.target.value === 'outro' ? 3 : Number(e.target.value))}>
                            <option value={1}>Todo dia</option>
                            <option value={2}>Dia sim, dia não</option>
                            <option value={7}>1 vez por semana</option>
                            <option value="outro">A cada tantos dias</option>
                          </select>
                        </label>
                        {![1, 2, 7].includes(m.intervalo_dias || 1) && (
                          <label>A cada quantos dias
                            <input type="number" min="2" max="90" value={m.intervalo_dias}
                              onChange={(e) => alterar(m.id, 'intervalo_dias', Math.max(2, Number(e.target.value) || 2))} />
                          </label>
                        )}
                        {m.intervalo_dias === 7 && (
                          <label>Em qual dia
                            <select value={m.dia_semana || ''} onChange={(e) => alterar(m.id, 'dia_semana', e.target.value)}>
                              <option value="">Qualquer dia</option>
                              {DIAS_SEMANA.map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
                            </select>
                          </label>
                        )}
                      </>
                    )}
                    {!m.uso_continuo && !m.se_necessario && (
                      <label>Por quantos dias
                        <input type="number" min="0" max="365" value={m.duracao_dias || ''} placeholder="ex.: 5"
                          className={!m.perguntar_farmacia && falta.includes('por quantos dias') ? 'cf-falta' : undefined}
                          aria-invalid={!m.perguntar_farmacia && falta.includes('por quantos dias')}
                          onChange={(e) => alterar(m.id, 'duracao_dias', Number(e.target.value) || 0)} />
                      </label>
                    )}
                    <label>Quantidade na receita
                      <span className="cf-par">
                        <input type="number" min="0" aria-label="Quantidade total na receita" value={m.quantidade_receitada || ''} placeholder="ex.: 21"
                          onChange={(e) => alterar(m.id, 'quantidade_receitada', Number(e.target.value) || 0)} />
                        <select aria-label="Unidade" value={m.unidade_receitada || ''} onChange={(e) => alterar(m.id, 'unidade_receitada', e.target.value)}>
                          {UNIDADES.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
                        </select>
                      </span>
                    </label>
                    <label className="cf-largo">Orientações<input value={m.instrucoes} placeholder="ex.: depois de comer" onChange={(e) => alterar(m.id, 'instrucoes', e.target.value)} /></label>

                    {falta.length > 0 && (
                      <label className="cf-check cf-largo">
                        <input type="checkbox" checked={Boolean(m.perguntar_farmacia)} onChange={(e) => alterar(m.id, 'perguntar_farmacia', e.target.checked)} />
                        O médico não definiu. Perguntar na farmácia.
                      </label>
                    )}
                    <button type="button" className="link cf-largo cf-remover" onClick={() => setMeds((l) => l.filter((x) => x.id !== m.id))}>
                      Remover este remédio
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        <button type="button" className="link cf-adicionar" onClick={() => {
          const novo = novoRemedio(meds.length)
          setMeds((l) => [...l, novo])
          setAbertos((s) => new Set(s).add(novo.id))
        }}>
          Adicionar remédio que faltou
        </button>

        <fieldset className="cf-quem">
          <legend>Quem está conferindo?</legend>
          <div className="cf-opcoes">
            {QUEM.map(([id, rotulo]) => (
              <label key={id}>
                <input type="radio" name="quem" value={id} checked={quem === id} onChange={() => setQuem(id)} />
                {rotulo}
              </label>
            ))}
          </div>
          {quem === 'ninguem' && (
            <p className="cf-conta">
              O cartão sai com o aviso "ainda não conferido" e um QR code para o farmacêutico conferir quando a pessoa for
              buscar o remédio.
            </p>
          )}
        </fieldset>

        {pendentes.length > 0 && (
          <div className="cf-aviso cf-pendente" role="status">
            <p>
              Antes de continuar, falta:{' '}
              {juntar(pendentes.map((m) => `${m.nome || 'remédio sem nome'} (${juntar(dadosFaltando(m))})`))}.
              Preencha o campo destacado ou marque "O médico não definiu. Perguntar na farmácia." no remédio.
            </p>
            <button type="button" className="link" onClick={() => {
              const li = document.getElementById(`remedio-${pendentes[0].id}`)
              li?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              setTimeout(() => (li?.querySelector('.cf-falta') || li?.querySelector('input'))?.focus({ preventScroll: true }), 400)
            }}>Ir para o remédio</button>
          </div>
        )}
        {!valido && <p className="cf-conta" role="status">Cada remédio precisa de um nome e de pelo menos um horário.</p>}

        <div className="cf-fim">
          <button type="button" className="botao botao-primario" disabled={!podeContinuar} onClick={continuar}>Confere, continuar</button>
          <button type="button" className="link" onClick={onVoltar}>{previa ? 'Trocar a foto' : 'Voltar'}</button>
        </div>
      </div>

      {ampliada && (
        <div className="modal-fundo" onClick={() => setAmpliada(false)}>
          <div className="cf-ampliada" role="dialog" aria-modal="true" aria-label="Foto da receita ampliada" onClick={(e) => e.stopPropagation()}>
            <img src={previa} alt="Foto da receita, ampliada" />
            <button type="button" className="botao" onClick={() => setAmpliada(false)}>Fechar</button>
          </div>
        </div>
      )}
    </section>
  )
}
