import { useRef, useState } from 'react'
import Icone from './Icone'
import Pilula from './Pilula'
import { PERIODOS } from '../lib/horarios'
import { esperadoDoRemedio } from '../lib/meMostra'
import { leituraSalva } from '../lib/exemplosSalvos'
import { corDoIndice } from '../lib/cores'

const EXEMPLOS = [
  {
    arquivo: 'exemplos/receita-manuscrita.svg',
    titulo: 'Escrita à mão',
    detalhe: '3 remédios, dados fictícios',
    letra: true,
    previa: ['1. Amoxicilina 500mg', '  1 cáps de 8/8h por 7 dias', '2. Ibuprofeno 600mg', '  1 cp 12/12h por 3 dias', '3. Soro fisiológico 0,9%'],
  },
  {
    arquivo: 'exemplos/receita-ubs.svg',
    titulo: 'Digitada na UBS',
    detalhe: '4 remédios, dados fictícios',
    letra: false,
    previa: ['Losartana potássica 50 mg', '1 comprimido de 12 em 12 horas', 'Metformina 850 mg', '1 comprimido após o café', 'Sinvastatina 20 mg'],
  },
]

// A faixa do dia mostra os remédios da receita de exemplo escrita à mão, com as mesmas cores e formas do app.
const meds = (leituraSalva(EXEMPLOS[0].arquivo)?.medicamentos || []).map((m, i) => ({ ...m, cor: corDoIndice(i) }))
const DIA = PERIODOS.map((p) => ({ ...p, meds: meds.filter((m) => esperadoDoRemedio(m)[p.id]) }))

export default function Inicio({ onImagem, onTexto, onManual, erro }) {
  const camera = useRef(null)
  const galeria = useRef(null)
  const [colando, setColando] = useState(false)
  const [texto, setTexto] = useState('')

  const escolher = (e) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (arquivo) onImagem(arquivo)
  }

  return (
    <>
      <section className="in-hero">
        <h1>Me mostra como você vai tomar?</h1>
        <div className="in-hero-lado">
          <p>
            Para o agente de saúde ou o farmacêutico: fotografe a receita e peça para a pessoa colocar cada remédio na hora
            do dia. Onde ela se confundir, você explica antes de ela ir para casa.
          </p>
          {erro && <p className="cf-aviso" role="alert">{erro}</p>}
          <button type="button" className="botao botao-primario" onClick={() => camera.current.click()}>
            <Icone nome="camera" tamanho={28} /> Fotografar receita
          </button>
          <div className="in-links">
            <button type="button" className="link" onClick={() => galeria.current.click()}>Escolher foto</button>
            <button type="button" className="link" aria-expanded={colando} onClick={() => setColando((v) => !v)}>Colar texto</button>
            <button type="button" className="link" onClick={onManual}>Digitar</button>
          </div>
          <a className="link in-video" href="./demo.mp4" target="_blank" rel="noreferrer">
            <Icone nome="seta" tamanho={20} /> Ver o vídeo de 1 minuto
          </a>
          <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={escolher} />
          <input ref={galeria} type="file" accept="image/*" hidden onChange={escolher} />
          {colando && (
            <form className="in-colar" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) onTexto(texto) }}>
              <label htmlFor="texto-receita">Cole aqui o texto da receita</label>
              <textarea id="texto-receita" rows={5} value={texto} onChange={(e) => setTexto(e.target.value)}
                placeholder="Ex.: Losartana 50 mg, 1 comprimido de 12 em 12 horas. Uso contínuo." />
              <button className="botao" disabled={!texto.trim()}>Ler receita</button>
            </form>
          )}
        </div>
      </section>

      <section className="in-dia" aria-label="Um dia de remédios, do acordar até a hora de dormir">
        {DIA.map((p) => (
          <div key={p.id} className={`in-momento faixa-${p.id}`}>
            <div>
              <Icone nome={p.id} tamanho={48} />
              <div className="in-hora">{p.hora}</div>
              <div className="in-rotulo">{p.rotulo}</div>
            </div>
            <div className="in-remedios">
              {p.meds.map((m) => (
                <span key={m.nome} className="in-bolinha"><Pilula forma={m.forma} formato={m.formato} cor={m.cor} tamanho={42} rotulo={m.nome} /></span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="in-mais">
        <div className="in-como">
          <h2>Como funciona</h2>
          <ol>
            <li><span className="in-num">1</span><span><strong>O profissional confere</strong><br />Compare a leitura com a foto da receita.</span></li>
            <li><span className="in-num">2</span><span><strong>Quem vai tomar mostra</strong><br />É só tocar nos desenhos. Não precisa saber ler.</span></li>
            <li><span className="in-num">3</span><span><strong>O papel vai para casa</strong><br />Desenhos, quadradinhos para marcar e etiquetas para a caixa. Funciona até para quem mora sozinho e não lê.</span></li>
          </ol>
        </div>
        <div className="in-exemplos">
          <h2>Sem receita por perto? Teste com uma destas</h2>
          <div className="in-cartas">
            {EXEMPLOS.map((ex) => (
              <button key={ex.arquivo} type="button" className="in-carta" onClick={() => onImagem(ex.arquivo)}>
                <span aria-hidden="true" className={`in-papel ${ex.letra ? 'letra' : ''}`}>
                  {ex.previa.map((l, i) => <span key={i}>{l}</span>)}
                </span>
                <span><strong>{ex.titulo}</strong><br />{ex.detalhe}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
