import { useMemo, useState } from 'react'
import dados from './casos.json'
import salvos from './resultados.json'
import { pontuarCaso, resumir } from './pontuar'
import Icone from '../components/Icone'
import { prepararImagem } from '../lib/imagem'
import { lerReceita } from '../lib/api'

const { casos } = dados
const PODE_RODAR = import.meta.env.DEV

const caminhoImagem = (c) => c.arquivo || `avaliacao/${c.id}.svg`
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0)

export default function Avaliacao() {
  const [execucao, setExecucao] = useState(salvos)
  const [rodando, setRodando] = useState(null)
  const [erro, setErro] = useState('')

  const pontuacoes = useMemo(
    () => casos.map((c) => (execucao.casos?.[c.id]?.resultado ? pontuarCaso(c, execucao.casos[c.id].resultado) : null)),
    [execucao],
  )
  const feitas = pontuacoes.filter(Boolean)
  const total = resumir(feitas)
  const falhas = casos.filter((c) => execucao.casos?.[c.id]?.erro).length

  const rodar = async () => {
    setErro('')
    const nova = { rodadoEm: new Date().toISOString(), casos: {} }
    for (const [i, c] of casos.entries()) {
      // Pausa entre leituras para respeitar o limite por minuto do plano gratuito.
      if (i > 0) await new Promise((r) => setTimeout(r, 4000))
      setRodando(c.id)
      const inicio = performance.now()
      try {
        const corpo = c.tipo === 'texto'
          ? { texto: c.texto }
          : await prepararImagem(caminhoImagem(c)).then((i) => ({ imagem: i.base64, tipo: i.tipo }))
        const resultado = await lerReceita(corpo)
        nova.casos[c.id] = { resultado, segundos: Math.round((performance.now() - inicio) / 100) / 10 }
      } catch (e) {
        nova.casos[c.id] = { erro: e.message }
      }
      setExecucao({ ...nova })
    }
    setRodando(null)
    const r = await fetch('/__salvar-avaliacao', { method: 'POST', body: JSON.stringify(nova, null, 2) })
    if (!r.ok) setErro('Rodou, mas não consegui salvar resultados.json.')
  }

  return (
    <div className="app">
      <header className="topo">
        <div className="topo-dentro">
          <div className="topo-esquerda">
            <a className="link topo-voltar" href="./" aria-label="Voltar para o app">
              <Icone nome="voltar" tamanho={22} /> Voltar
            </a>
            <a className="marca" href="./">Receita Clara</a>
          </div>
        </div>
      </header>
      <main className="avaliacao larga">
        <h1>Como medi a qualidade da leitura</h1>
        <p className="lead">
          Montei {casos.length} receitas fictícias, das fáceis às difíceis, cada uma com um gabarito: imagens geradas no
          computador e 3 fotos de celular de receitas escritas à mão (nomes inventados). Passei todas
          pelo Receita Clara e conferi, item por item, se a IA leu certo. O mais importante: quando a IA erra,
          ela avisa que a leitura estava difícil? Um erro sem aviso é o pior caso.
        </p>

        {feitas.length > 0 ? (
          <div className="placar">
            <div className="placar-item"><strong>{pct(total.acertos, total.total)}%</strong><span>dos itens conferidos certos ({total.acertos} de {total.total})</span></div>
            <div className="placar-item"><strong>{total.encontrados}/{total.esperados}</strong><span>remédios encontrados</span></div>
            <div className={`placar-item ${total.alucinacoes ? 'ruim' : 'bom'}`}><strong>{total.alucinacoes}</strong><span>remédios inventados</span></div>
            <div className={`placar-item ${total.errosSilenciosos ? 'ruim' : 'bom'}`}><strong>{total.errosSilenciosos}</strong><span>erros sem aviso</span></div>
            {falhas > 0 && <div className="placar-item ruim"><strong>{falhas}</strong><span>leituras que falharam (serviço fora do ar)</span></div>}
          </div>
        ) : (
          <div className="alerta">A avaliação ainda não foi rodada.</div>
        )}
        {execucao.rodadoEm && (
          <>
            <p className="pequeno">Rodada em {new Date(execucao.rodadoEm).toLocaleString('pt-BR')}. Item = cada coisa conferida contra o gabarito: se o remédio foi encontrado, a dosagem, quantas vezes ao dia, a duração e, quando a receita pede, outros detalhes. Erro sem aviso = a IA errou e marcou a leitura como clara, ou deixou de fora um remédio.</p>
            <p className="pequeno"><strong>Leia com contexto:</strong> a amostra é pequena. São {casos.length} receitas, e só 3 são fotos reais escritas à mão, o caso difícil de verdade no Brasil. O resultado mostra que os casos montados estão cobertos, não que a leitura é perfeita. O próximo passo é medir com receitas manuscritas reais, anonimizadas.</p>
          </>
        )}

        {PODE_RODAR && (
          <div className="barra">
            <button className="botao botao-primario" onClick={rodar} disabled={Boolean(rodando)}>
              {rodando ? `Lendo ${casos.findIndex((c) => c.id === rodando) + 1} de ${casos.length}…` : 'Rodar avaliação (usa a API)'}
            </button>
            {erro && <span className="alerta alerta-erro">{erro}</span>}
          </div>
        )}

        <section className="aprendizados">
          <h2>O que a avaliação revelou (e eu corrigi)</h2>
          <ol>
            <li>
              <strong>Remédio semanal virava diário.</strong> Na receita com "1 vez por semana" e "dia sim, dia não", o
              cartão mandava tomar todo dia, sem nenhum aviso. Erro grave: alendronato todo dia faz mal. Agora o app
              entende intervalo de dias e o dia da semana, e o cartão avisa "não é todo dia".
            </li>
            <li>
              <strong>Foto cortada: dúvida escrita, mas leitura marcada como clara.</strong> A IA percebia o corte, mas
              às vezes marcava a leitura como clara ou deixava o remédio de fora. Agora qualquer dúvida derruba a
              confiança e o remédio aparece em vermelho para a pessoa conferir.
            </li>
            <li>
              <strong>Serviço gratuito sobrecarregado.</strong> Algumas leituras falhavam por excesso de uso. O servidor
              agora tenta de novo sozinho antes de mostrar erro.
            </li>
            <li>
              <strong>Fotos reais de celular pegaram o que as imagens geradas não pegavam.</strong> A IA marcava "uso
              contínuo" sem estar escrito, leu "1 e ½ comprimido" como "meio comprimido", completou uma dosagem que não
              estava na receita e trocou um nome escrito errado ("Alentradona") sem avisar. Ajustei as regras: agora ela
              só marca o que está escrito, avisa quando corrige um nome e marca frações escritas à mão como "confira".
            </li>
          </ol>
        </section>

        <div className="casos">
          {casos.map((c, i) => {
            const p = pontuacoes[i]
            const exec = execucao.casos?.[c.id]
            const ok = p ? p.verificacoes.filter((v) => v.ok).length : 0
            return (
              <details key={c.id} className="caso" open={Boolean(p && ok < p.verificacoes.length)}>
                <summary>
                  {c.tipo === 'imagem' ? <img src={caminhoImagem(c)} alt="" /> : <span className="caso-texto">texto</span>}
                  <span className="caso-titulo">
                    <strong>{c.titulo}</strong>
                    <span className={`dificuldade dif-${c.dificuldade}`}>{c.dificuldade}</span>
                  </span>
                  <span className="caso-nota">
                    {exec?.erro ? 'erro' : p ? `${ok}/${p.verificacoes.length}` : rodando === c.id ? '…' : '—'}
                  </span>
                </summary>
                {exec?.erro && <p className="alerta alerta-erro">{exec.erro}</p>}
                {c.tipo === 'texto' && <pre className="caso-entrada">{c.texto}</pre>}
                {p && (
                  <table>
                    <thead><tr><th>Remédio</th><th>O que conferimos</th><th>O que a IA leu</th><th /></tr></thead>
                    <tbody>
                      {p.verificacoes.map((v, j) => (
                        <tr key={j} className={v.ok ? '' : 'falhou'}>
                          <td>{v.remedio}</td><td>{v.campo}</td><td>{v.lido}</td><td>{v.ok ? 'certo' : 'errado'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {exec?.segundos && <p className="pequeno">Tempo de leitura: {exec.segundos}s · legibilidade informada pela IA: {exec.resultado.legibilidade}</p>}
              </details>
            )
          })}
        </div>
      </main>
    </div>
  )
}
