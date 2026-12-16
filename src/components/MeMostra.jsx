import { useEffect, useRef, useState } from 'react'
import Pilula from './Pilula'
import { ZONAS, compararDemonstracao } from '../lib/meMostra'
import { fraseDoRemedio } from '../lib/horarios'
import { falar, pararFala, falaDisponivel } from '../lib/fala'
import { gerarId } from '../lib/cores'

const INSTRUCAO =
  'Me mostra como você vai tomar. Arraste cada remédio para a hora do dia em que você vai tomar. ' +
  'Se toma mais de uma vez por dia, coloque o mesmo remédio em mais de um lugar.'

export default function MeMostra({ medicamentos, onConcluir, onPular }) {
  const [colocacoes, setColocacoes] = useState([])
  const [selecionado, setSelecionado] = useState(null)
  const [arrasto, setArrasto] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [tentativas, setTentativas] = useState(1)
  const inicio = useRef(null)

  useEffect(() => pararFala, [])

  const porId = Object.fromEntries(medicamentos.map((m) => [m.id, m]))

  const colocar = (medId, zona) => {
    setColocacoes((c) => [...c, { id: gerarId(), medId, zona }])
    setSelecionado(null)
  }

  // Arrastar com o dedo ou com o mouse. Um toque sem arrastar seleciona o remédio.
  const aoApertar = (e, medId) => {
    inicio.current = { medId, x: e.clientX, y: e.clientY, arrastando: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const aoMover = (e) => {
    const i = inicio.current
    if (!i) return
    if (!i.arrastando && Math.hypot(e.clientX - i.x, e.clientY - i.y) > 8) i.arrastando = true
    if (i.arrastando) setArrasto({ medId: i.medId, x: e.clientX, y: e.clientY })
  }
  const aoSoltar = (e) => {
    const i = inicio.current
    inicio.current = null
    setArrasto(null)
    if (!i) return
    if (!i.arrastando) {
      const med = porId[i.medId]
      setSelecionado((s) => (s === i.medId ? null : i.medId))
      falar(`${med.nome}. Agora toque na hora do dia.`)
      return
    }
    const zona = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-zona]')?.dataset.zona
    if (zona) colocar(i.medId, zona)
  }

  const conferir = () => {
    const r = compararDemonstracao(medicamentos, colocacoes)
    setResultado(r)
    falar(r.acertou ? 'Muito bem! Você mostrou certinho como vai tomar.' : `Quase. Vamos rever ${r.problemas.length === 1 ? 'um ponto' : `${r.problemas.length} pontos`}.`)
  }

  const tentarDeNovo = () => {
    setColocacoes([])
    setResultado(null)
    setTentativas((t) => t + 1)
  }

  if (resultado) {
    return (
      <section className="me-mostra">
        {resultado.acertou ? (
          <div className="resultado-mostra certo">
            <span className="resultado-icone" aria-hidden>🎉</span>
            <h1>Entendeu como tomar!</h1>
            <p>{tentativas === 1 ? 'Acertou tudo na primeira tentativa.' : `Acertou tudo na ${tentativas}ª tentativa.`}</p>
            <button className="botao botao-primario botao-grande-centro" onClick={() => onConcluir({ acertou: true, tentativas })}>
              Ver o cartão de remédios
            </button>
          </div>
        ) : (
          <div className="resultado-mostra">
            <h1>Vamos rever {resultado.problemas.length === 1 ? 'este ponto' : 'estes pontos'}</h1>
            <p className="lead">Para quem está acompanhando: explique de novo só o que está abaixo.</p>
            <ul className="problemas">
              {resultado.problemas.map((p, i) => {
                const med = porId[p.medId]
                return (
                  <li key={i}>
                    <Pilula forma={med.forma} cor={med.cor} tamanho={40} />
                    <div>
                      <strong>{p.texto}</strong>
                      <span className="pequeno">O certo: {fraseDoRemedio(med)}</span>
                    </div>
                    {falaDisponivel && (
                      <button className="botao-ouvir" aria-label={`Ouvir explicação de ${med.nome}`} onClick={() => falar(`${p.texto} O certo é: ${fraseDoRemedio(med)}`)}>🔊</button>
                    )}
                  </li>
                )
              })}
            </ul>
            <div className="acoes">
              <button className="botao botao-primario" onClick={tentarDeNovo}>Tentar de novo</button>
              <button className="botao" onClick={() => onConcluir({ acertou: false, tentativas })}>Ir para o cartão mesmo assim</button>
            </div>
          </div>
        )}
      </section>
    )
  }

  const arrastado = arrasto && porId[arrasto.medId]

  return (
    <section className="me-mostra">
      <div className="me-mostra-topo">
        <div>
          <p className="pequeno etapa-rotulo">Me Mostra</p>
          <h1>Me mostra como você vai tomar?</h1>
          <p className="lead">
            Entregue o celular para quem vai tomar os remédios. Ela arrasta cada remédio para a hora do dia,
            sem precisar ler. No fim, o app mostra onde houve confusão.
          </p>
        </div>
        {falaDisponivel && <button className="botao" onClick={() => falar(INSTRUCAO)}>🔊 Ouvir como fazer</button>}
      </div>

      <div className="bandeja" aria-label="Remédios para arrastar">
        {medicamentos.map((m) => (
          <button
            key={m.id}
            className={`ficha ${selecionado === m.id ? 'selecionada' : ''}`}
            style={{ '--cor': m.cor }}
            onPointerDown={(e) => aoApertar(e, m.id)}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={() => { inicio.current = null; setArrasto(null) }}
            aria-pressed={selecionado === m.id}
          >
            <Pilula forma={m.forma} cor={m.cor} tamanho={48} />
            <span className="ficha-nome">{m.nome}</span>
            {m.dosagem && <span className="ficha-dose">{m.dosagem}</span>}
          </button>
        ))}
      </div>
      {selecionado && <p className="dica" role="status">Agora toque na hora do dia para colocar <strong>{porId[selecionado].nome}</strong>.</p>}

      <div className="zonas">
        {ZONAS.map((z) => (
          <div
            key={z.id}
            data-zona={z.id}
            className={`zona zona-${z.id} ${selecionado ? 'zona-ativa' : ''}`}
            onClick={() => selecionado && colocar(selecionado, z.id)}
            role={selecionado ? 'button' : undefined}
            aria-label={selecionado ? `Colocar ${porId[selecionado].nome} em ${z.rotulo}` : z.rotulo}
          >
            <div className="zona-titulo"><span aria-hidden>{z.icone}</span> {z.rotulo}</div>
            <div className="zona-itens">
              {colocacoes.filter((c) => c.zona === z.id).map((c) => {
                const m = porId[c.medId]
                return (
                  <button
                    key={c.id}
                    className="colocado"
                    aria-label={`Tirar ${m.nome} de ${z.rotulo}`}
                    onClick={(e) => { e.stopPropagation(); setColocacoes((l) => l.filter((x) => x.id !== c.id)) }}
                  >
                    <Pilula forma={m.forma} cor={m.cor} tamanho={30} /> {m.nome} <span aria-hidden>×</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="acoes acoes-fim">
        <button className="botao botao-primario" disabled={!colocacoes.length} onClick={conferir}>✅ Pronto, conferir</button>
        <button className="botao" onClick={onPular}>Pular esta etapa</button>
      </div>

      {arrastado && (
        <div className="fantasma" style={{ left: arrasto.x, top: arrasto.y }} aria-hidden>
          <Pilula forma={arrastado.forma} cor={arrastado.cor} tamanho={56} />
        </div>
      )}
    </section>
  )
}
