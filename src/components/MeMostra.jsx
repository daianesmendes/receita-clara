import { useEffect, useRef, useState } from 'react'
import Pilula from './Pilula'
import Simbolo from './Simbolo'
import { simboloDe } from '../lib/simbolos'
import Icone from './Icone'
import { ZONAS, conferirRemedio, explicarRemedio, resumoDoRemedio } from '../lib/meMostra'
import { falar, falarSozinho, pararFala, falaDisponivel, vozAutomaticaLigada, definirVozAutomatica } from '../lib/fala'
import { nomeComDose, horasForaDaFaixa } from '../lib/horarios'
import { descreverRemedio } from '../lib/cores'

const juntarNomes = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] || '')

// Fundo e texto de cada momento (tokens do redesenho).
const FAIXA = {
  acordar: ['var(--acordar)', 'var(--tinta)'],
  cafe: ['var(--cafe)', 'var(--tinta)'],
  almoco: ['var(--almoco)', 'var(--tinta)'],
  tarde: ['var(--tarde)', 'var(--tinta)'],
  janta: ['var(--janta)', '#fff'],
  cama: ['var(--cama)', '#fff'],
  sos: ['var(--papel)', 'var(--tinta)'],
}

/**
 * Me Mostra: um remédio por vez. Tocar num momento do dia coloca o remédio; tocar de novo tira.
 * Também dá para arrastar o remédio do topo até o momento. Ao confirmar, marca "Faltou" e "Sobrou".
 */
export default function MeMostra({ medicamentos, onConcluir, onPular }) {
  const [indice, setIndice] = useState(0)
  const [marcados, setMarcados] = useState([])
  const [conferido, setConferido] = useState(null) // resultado de conferirRemedio
  const [historico, setHistorico] = useState([]) // [{ medId, tentativas, certo }]
  const [tentativas, setTentativas] = useState(1)
  const [errou, setErrou] = useState(false) // errou alguma vez neste remédio
  const [arrasto, setArrasto] = useState(null)
  const [vozLigada, setVozLigada] = useState(vozAutomaticaLigada)
  const inicio = useRef(null)

  useEffect(() => pararFala, [])

  const terminou = indice >= medicamentos.length
  const med = medicamentos[indice]
  const foraDaFaixa = med ? horasForaDaFaixa(med) : {}

  const alternarVoz = () => {
    definirVozAutomatica(!vozLigada)
    setVozLigada(!vozLigada)
  }

  // A pergunta falada diz o nome e como é o remédio, para quem não lê o nome escrito.
  const textoPergunta = (m) => {
    const desc = descreverRemedio(m)
    const simb = simboloDe(medicamentos, m)
    return `${m.nome}${desc ? `, ${desc}` : ''}${simb ? `, símbolo ${simb.nome}` : ''}. Quando você toma este remédio? Toque na hora do dia. Se toma mais de uma vez, toque em mais de uma.`
  }
  const perguntar = () => falar(textoPergunta(med))

  // Cada remédio novo que aparece é anunciado em voz alta (se a voz automática estiver ligada).
  useEffect(() => {
    if (medicamentos[indice]) falarSozinho(textoPergunta(medicamentos[indice]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice])

  const alternar = (zona) => {
    setConferido(null)
    const tirando = marcados.includes(zona)
    const z = ZONAS.find((x) => x.id === zona)
    // Diz em voz alta o que foi tocado: quem não lê confirma pelo som.
    falarSozinho(tirando ? `Tirou. ${z.rotulo}` : z.rotulo)
    setMarcados((m) => (m.includes(zona) ? m.filter((x) => x !== zona) : [...m, zona]))
  }

  const confirmar = () => {
    const r = conferirRemedio(med, marcados)
    if (!r.certo) setErrou(true)
    setConferido(r)
    falarSozinho(r.certo ? `Isso mesmo. ${resumoDoRemedio(med)}` : `Vamos ver de novo juntos. ${explicarRemedio(med)}`)
  }

  const proximo = (certo) => {
    setHistorico((h) => [...h, { medId: med.id, tentativas: errou ? Math.max(2, tentativas) : 1, certo }])
    setErrou(false)
    setIndice((i) => i + 1)
    setMarcados([])
    setConferido(null)
    setTentativas(1)
  }

  const tentarDeNovo = () => {
    setConferido(null)
    setTentativas((t) => t + 1)
  }

  // Arrastar o remédio do topo até um momento: alternativa ao toque.
  const aoApertar = (e) => {
    inicio.current = { x: e.clientX, y: e.clientY, arrastando: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const aoMover = (e) => {
    const i = inicio.current
    if (!i) return
    if (!i.arrastando && Math.hypot(e.clientX - i.x, e.clientY - i.y) > 8) i.arrastando = true
    if (i.arrastando) setArrasto({ x: e.clientX, y: e.clientY })
  }
  const aoSoltar = (e) => {
    const i = inicio.current
    inicio.current = null
    setArrasto(null)
    if (!i?.arrastando) return
    const zona = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-zona]')?.dataset.zona
    if (zona && !marcados.includes(zona)) alternar(zona)
  }

  if (terminou) {
    const comDuvida = historico.filter((h) => !h.certo).map((h) => medicamentos.find((m) => m.id === h.medId))
    const maxTentativas = Math.max(1, ...historico.map((h) => h.tentativas))
    // Acertou depois de rever: vale reforçar antes de a pessoa ir embora.
    const revistos = historico.filter((h) => h.certo && h.tentativas > 1).map((h) => medicamentos.find((m) => m.id === h.medId)?.nome)
    const resultado = { acertou: comDuvida.length === 0, tentativas: maxTentativas }
    return (
      <section className="mm-fim">
        <h1>{resultado.acertou ? 'Entendeu como tomar.' : 'Ficou dúvida em alguns remédios.'}</h1>
        <p className="lead">
          {resultado.acertou
            ? maxTentativas === 1 ? 'Acertou todos na primeira vez.' : `Acertou todos, mas precisou rever ${juntarNomes(revistos)}. Vale reforçar antes de a pessoa ir para casa.`
            : `Explique de novo só estes, antes de a pessoa ir para casa.${revistos.length ? ` Também precisou rever ${juntarNomes(revistos)}.` : ''}`}
        </p>
        {comDuvida.length > 0 && (
          <ul className="mm-duvidas">
            {comDuvida.map((m) => (
              <li key={m.id}>
                <span className="mm-duvida-desenho">
                  <Simbolo medicamentos={medicamentos} med={m} tamanho={30} />
                  <Pilula forma={m.forma} formato={m.formato} cor={m.cor} tamanho={48} rotulo={m.nome} />
                </span>
                <span>{explicarRemedio(m)}</span>
                {falaDisponivel && (
                  <button type="button" className="mm-som" aria-label={`Ouvir a explicação de ${m.nome}`} onClick={() => falar(explicarRemedio(m))}>
                    <Icone nome="som" tamanho={24} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="botao botao-primario mm-cta" onClick={() => onConcluir(resultado)}>
          Ver o cartão de remédios
        </button>
      </section>
    )
  }

  return (
    <section className="mm" aria-labelledby="mm-pergunta">
      <div className="mm-topo">
        <div className="mm-desenho">
        <button
          type="button"
          className="mm-remedio"
          aria-label={`${med.nome}. Arraste até a hora do dia ou toque na hora.`}
          onPointerDown={aoApertar}
          onPointerMove={aoMover}
          onPointerUp={aoSoltar}
          onPointerCancel={() => { inicio.current = null; setArrasto(null) }}
        >
          <Pilula forma={med.forma} formato={med.formato} cor={med.cor} tamanho={84} />
        </button>
        <span className="mm-simbolo"><Simbolo medicamentos={medicamentos} med={med} tamanho={40} /></span>
        </div>
        <div className="mm-titulo">
          <p className="mm-progresso">Remédio {indice + 1} de {medicamentos.length} · {nomeComDose(med)}</p>
          <h1 id="mm-pergunta">Quando você toma este?</h1>
          {falaDisponivel && (
            <button type="button" className="link mm-voz" aria-label="Voz automática" aria-pressed={vozLigada} onClick={alternarVoz}>
              <Icone nome={vozLigada ? 'som' : 'mudo'} tamanho={20} />
              {vozLigada ? 'Voz ligada' : 'Voz desligada'}
            </button>
          )}
        </div>
        {falaDisponivel && (
          <button type="button" className="mm-som" aria-label="Ouvir a pergunta" onClick={perguntar}>
            <Icone nome="som" tamanho={24} />
          </button>
        )}
      </div>

      <p className="mm-caixa">
        <Icone nome="caixa" tamanho={26} />
        <span><strong>Para quem acompanha:</strong> mostre a caixa deste remédio para a pessoa enquanto pergunta.</span>
      </p>

      <div className="mm-faixa">
        {ZONAS.map((z) => {
          // Hora real da receita quando ela não é a hora de referência do momento (ex.: janta às 18h).
          const hora = foraDaFaixa[z.id] || z.hora
          const ligado = marcados.includes(z.id)
          const faltou = conferido?.faltou.includes(z.id)
          const sobrou = conferido?.sobrou.includes(z.id)
          const [fundo, texto] = FAIXA[z.id]
          return (
            <button
              key={z.id}
              type="button"
              data-zona={z.id}
              className={`mm-momento ${z.id === 'sos' ? 'mm-sos' : ''}`}
              style={{ background: fundo, color: texto }}
              aria-pressed={ligado}
              aria-label={`${z.rotulo}${hora ? `, ${hora}` : ''}${faltou ? '. Faltou' : ''}${sobrou ? '. Sobrou' : ''}`}
              onClick={() => alternar(z.id)}
            >
              <Icone nome={z.id} tamanho={z.id === 'sos' ? 32 : 40} />
              <span className="mm-rotulo">
                {z.rotulo}
                {hora && <span className={`mm-hora ${foraDaFaixa[z.id] ? 'mm-hora-real' : ''}`}>{hora}</span>}
              </span>
              {faltou && <span className="mm-marca">Faltou</span>}
              {sobrou && <span className="mm-marca">Sobrou</span>}
              <span className={`mm-lugar ${ligado ? 'ligado' : ''} ${faltou ? 'faltou' : ''} ${sobrou ? 'sobrou' : ''}`}
                style={{ borderColor: ligado ? 'transparent' : texto }}>
                {(ligado || faltou) && <Pilula forma={med.forma} formato={med.formato} cor={med.cor} tamanho={48} />}
                {sobrou && <span className="mm-risco"><Icone nome="x" tamanho={52} /></span>}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mm-rodape">
        {conferido && (
          <div role="status" className={`mm-resultado ${conferido.certo ? 'certo' : 'errado'}`}>
            <span className="mm-resultado-icone"><Icone nome={conferido.certo ? 'check' : 'refazer'} tamanho={34} /></span>
            <span>
            <strong className="mm-msg">{conferido.certo ? 'Isso mesmo.' : 'Vamos ver de novo juntos.'}</strong>
            <span className="mm-dica">{conferido.certo ? resumoDoRemedio(med) : explicarRemedio(med)}</span>
            </span>
          </div>
        )}
        {!conferido && (
          <button type="button" className="botao botao-primario mm-cta" disabled={!marcados.length} onClick={confirmar}>
            <Icone nome="check" tamanho={28} /> É assim que eu tomo
          </button>
        )}
        {conferido?.certo && (
          <button type="button" className="botao botao-primario mm-cta" onClick={() => proximo(true)}>
            <Icone nome="seta" tamanho={28} /> {indice + 1 < medicamentos.length ? 'Próximo remédio' : 'Ver o resultado'}
          </button>
        )}
        {conferido && !conferido.certo && (
          <>
            <button type="button" className="botao botao-primario mm-cta" onClick={tentarDeNovo}><Icone nome="refazer" tamanho={28} /> Tentar de novo</button>
            <button type="button" className="mm-link" onClick={() => proximo(false)}>Seguir para o próximo remédio</button>
          </>
        )}
        <button type="button" className="mm-link" onClick={onPular}>Pular esta etapa</button>
      </div>

      {arrasto && (
        <div className="fantasma" style={{ left: arrasto.x, top: arrasto.y }} aria-hidden>
          <Pilula forma={med.forma} formato={med.formato} cor={med.cor} tamanho={56} />
        </div>
      )}
    </section>
  )
}
