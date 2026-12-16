import { useRef, useState } from 'react'

const EXEMPLOS = [
  { arquivo: 'exemplos/receita-ubs.svg', titulo: 'Receita digitada da UBS' },
  { arquivo: 'exemplos/receita-manuscrita.svg', titulo: 'Receita escrita à mão' },
]

export default function Inicio({ onImagem, onTexto, onManual, erro }) {
  const camera = useRef(null)
  const galeria = useRef(null)
  const [digitando, setDigitando] = useState(false)
  const [texto, setTexto] = useState('')

  const escolher = (e) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (arquivo) onImagem(arquivo)
  }

  return (
    <section className="inicio">
      <div className="hero">
        <p className="etapa-rotulo">Para agentes de saúde, farmacêuticos e famílias</p>
        <h1>Toda consulta termina com “entendeu?”.<br />Aqui, a pergunta é “me mostra?”.</h1>
        <p className="lead">
          Fotografe a receita e confira o que a IA leu. Depois, a pessoa mostra como vai tomar, arrastando cada
          remédio para a hora do dia, sem precisar ler. O app aponta onde houve confusão, e ela leva para casa um
          cartão com desenhos, voz e QR code.
        </p>
      </div>

      {erro && <div className="alerta alerta-erro" role="alert">{erro}</div>}

      <div className="acoes-principais">
        <button className="botao botao-grande botao-primario" onClick={() => camera.current.click()}>
          <span aria-hidden>📷</span> Fotografar a receita
        </button>
        <button className="botao botao-grande" onClick={() => galeria.current.click()}>
          <span aria-hidden>🖼️</span> Escolher uma foto
        </button>
        <button className="botao botao-grande" onClick={() => setDigitando((v) => !v)}>
          <span aria-hidden>⌨️</span> Colar o texto da receita
        </button>
        <button className="botao botao-grande" onClick={onManual}>
          <span aria-hidden>✍️</span> Preencher sem foto
        </button>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={escolher} />
        <input ref={galeria} type="file" accept="image/*" hidden onChange={escolher} />
      </div>

      {digitando && (
        <form
          className="digitar"
          onSubmit={(e) => {
            e.preventDefault()
            if (texto.trim()) onTexto(texto)
          }}
        >
          <label htmlFor="texto-receita">Copie aqui o que está escrito na receita</label>
          <textarea
            id="texto-receita"
            rows={6}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={'Ex.: Losartana 50 mg — tomar 1 comprimido de 12 em 12 horas. Uso contínuo.'}
          />
          <button className="botao botao-primario" disabled={!texto.trim()}>Ler receita</button>
        </form>
      )}

      <div className="exemplos">
        <h2>Quer testar? Use uma receita de exemplo</h2>
        <p className="pequeno">Receitas fictícias, criadas só para demonstração.</p>
        <div className="exemplos-lista">
          {EXEMPLOS.map((ex) => (
            <button key={ex.arquivo} className="exemplo" onClick={() => onImagem(ex.arquivo)}>
              <img src={ex.arquivo} alt="" />
              <span>{ex.titulo}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="como-funciona">
        <li><strong>1.</strong> Fotografe a receita (ou preencha à mão).</li>
        <li><strong>2.</strong> Quem lê bem confere o que a IA leu, com a foto ao lado.</li>
        <li><strong>3.</strong> <strong>Me Mostra:</strong> a pessoa arrasta os remédios para a hora do dia, e o app aponta a confusão.</li>
        <li><strong>4.</strong> Cartão com desenhos, voz e QR code para a família e o farmacêutico.</li>
      </ul>

      <p className="privacidade">
        🔒 O Receita Clara não guarda a sua foto: ela é usada só para ler a receita. Nome, CPF e
        dados do médico não são copiados para o cartão.
      </p>
      <p className="privacidade">
        📊 <a className="link-qualidade" href="./avaliacao.html">Veja como medimos a qualidade da leitura</a>
      </p>
    </section>
  )
}
