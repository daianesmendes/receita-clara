import { useEffect, useRef, useState } from 'react'
import Inicio from './components/Inicio'
import Icone from './components/Icone'
import Conferir from './components/Conferir'
import Cartao from './components/Cartao'
import MeMostra from './components/MeMostra'
import { lerReceita } from './lib/api'
import { prepararImagem } from './lib/imagem'
import { decodificarCartao } from './lib/compartilhar'
import { ROTINA_PADRAO, definirRotina } from './lib/horarios'
import { leituraSalva } from './lib/exemplosSalvos'
import { corDoIndice, gerarId } from './lib/cores'
import './App.css'

const MENSAGENS_LEITURA = [
  'Lendo a letra do médico…',
  'Separando cada remédio…',
  'Organizando os horários…',
  'Quase pronto…',
]

const comIdECor = (meds) => meds.map((m, i) => ({ ...m, id: m.id || gerarId(), cor: m.cor || corDoIndice(i) }))

function cartaoDoLink() {
  const codigo = window.location.hash.match(/cartao=([^&]+)/)?.[1]
  return codigo ? decodificarCartao(codigo) : null
}

export default function App() {
  const doLink = cartaoDoLink()
  const [etapa, setEtapa] = useState(doLink ? 'cartao' : 'inicio')
  const [resultado, setResultado] = useState(null)
  const [previa, setPrevia] = useState(null)
  const [previaTexto, setPreviaTexto] = useState(null)
  const [medicamentos, setMedicamentos] = useState(doLink ? comIdECor(doLink.medicamentos) : [])
  const [compartilhado, setCompartilhado] = useState(Boolean(doLink))
  const [conferidoPor, setConferidoPor] = useState(doLink?.meta.conferidoPor || null)
  const [demonstracao, setDemonstracao] = useState(doLink?.meta.demonstracao || null)
  // Rotina da pessoa (acorda, refeições, dorme): os momentos da faixa seguem a vida dela.
  const [rotina, setRotina] = useState(doLink?.meta.rotina || ROTINA_PADRAO)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState(0)
  const passos = useRef(0) // quantas etapas o app empilhou no histórico do navegador
  // Se o navegador voltar para uma etapa cujos dados já foram limpos, mostra o início.
  // A tela inicial mostra o dia de exemplo; as outras, o dia da pessoa.
  definirRotina(etapa === 'inicio' ? ROTINA_PADRAO : rotina)

  const semDados = (etapa === 'conferir' && !resultado) || (['mostra', 'cartao'].includes(etapa) && !medicamentos.length)

  // Cada etapa vira uma entrada no histórico: o botão Voltar do app e o do navegador fazem a mesma coisa.
  const ir = (nova) => {
    passos.current += 1
    history.pushState({ etapa: nova }, '')
    setEtapa(nova)
  }
  const voltar = () => {
    if (passos.current > 0) history.back()
    else recomecar()
  }
  useEffect(() => {
    history.replaceState({ etapa: history.state?.etapa || etapa }, '')
    const aoVoltar = (e) => {
      passos.current = Math.max(0, passos.current - 1)
      setEtapa(e.state?.etapa || 'inicio')
    }
    window.addEventListener('popstate', aoVoltar)
    return () => window.removeEventListener('popstate', aoVoltar)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (etapa !== 'lendo') return
    const t = setInterval(() => setMensagem((i) => Math.min(i + 1, MENSAGENS_LEITURA.length - 1)), 2500)
    return () => clearInterval(t)
  }, [etapa])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [etapa])

  // reserva: leitura salva usada se a API falhar (só nas receitas de exemplo).
  const ler = async (preparar, reserva) => {
    setErro('')
    setMensagem(0)
    setEtapa('lendo')
    const mostrar = (r, extra = {}) => {
      setResultado({ ...r, ...extra, medicamentos: comIdECor(r.medicamentos) })
      setConferidoPor(null)
      setRotina(ROTINA_PADRAO)
      setDemonstracao(null)
      ir('conferir')
    }
    try {
      const corpo = await preparar()
      mostrar(await lerReceita(corpo))
    } catch (e) {
      const salva = reserva?.()
      if (salva) {
        mostrar(salva, { modoDemonstracao: true })
        return
      }
      setErro(e.message)
      setEtapa('inicio')
    }
  }

  const lerImagem = (fonte) =>
    ler(
      async () => {
        const img = await prepararImagem(fonte)
        setPrevia(img.previa)
        setPreviaTexto(null)
        return { imagem: img.base64, tipo: img.tipo }
      },
      () => (typeof fonte === 'string' ? leituraSalva(fonte) : null),
    )

  const lerTexto = (texto) =>
    ler(async () => {
      setPrevia(null)
      setPreviaTexto(texto)
      return { texto }
    })

  const recomecar = () => {
    history.replaceState({ etapa: 'inicio' }, '', window.location.pathname + window.location.search)
    passos.current = 0
    setCompartilhado(false)
    setResultado(null)
    setMedicamentos([])
    setConferidoPor(null)
      setRotina(ROTINA_PADRAO)
    setDemonstracao(null)
    setPrevia(null)
    setPreviaTexto(null)
    setEtapa('inicio')
  }

  // Farmacêutico ou agente abre o QR de um cartão ainda não conferido e confere na hora.
  const conferirCartaoRecebido = () => {
    history.replaceState({ etapa: 'cartao' }, '', window.location.pathname + window.location.search)
    // O link não leva os dados da leitura da IA: o profissional confere direto com a receita em papel.
    const meds = medicamentos.map((m) => ({
      ...m, confianca: 'alta', motivo_duvida: '', trecho_original: '', manual: true,
      intervalo_dias: m.intervalo_dias || 1, dia_semana: m.dia_semana || '', principio_ativo: m.principio_ativo || '',
    }))
    setResultado({ eh_receita: true, legibilidade: 'boa', observacoes_gerais: '', medicamentos: meds })
    setCompartilhado(false)
    setPrevia(null)
    setPreviaTexto(null)
    ir('conferir')
  }

  return (
    <div className="app">
      <header className="topo nao-imprimir">
        <div className="topo-dentro">
          <div className="topo-esquerda">
            {etapa !== 'inicio' && etapa !== 'lendo' && !semDados && (
              <button type="button" className="link topo-voltar" onClick={voltar} aria-label="Voltar para a etapa anterior">
                <Icone nome="voltar" tamanho={22} /> Voltar
              </button>
            )}
            <button className="marca" onClick={recomecar} aria-label="Receita Clara, voltar ao início">
              Receita Clara
            </button>
          </div>
          <a className="topo-link" href="./avaliacao.html">Como a leitura é medida</a>
        </div>
      </header>

      <main className={{ mostra: 'cheia', conferir: 'larga', inicio: 'inicio-cheia' }[semDados ? 'inicio' : etapa]}>
        {(etapa === 'inicio' || semDados) && <Inicio
            onImagem={lerImagem}
            onTexto={lerTexto}
            onManual={() => {
              setPrevia(null)
              setPreviaTexto(null)
              setConferidoPor(null)
      setRotina(ROTINA_PADRAO)
              setDemonstracao(null)
              setResultado({ eh_receita: true, legibilidade: 'boa', observacoes_gerais: '', medicamentos: [] })
              ir('conferir')
            }}
            erro={erro}
          />}

        {etapa === 'lendo' && (
          <section className="lendo" aria-live="polite">
            {previa && <img className="lendo-previa" src={previa} alt="" />}
            <div className="carregando" aria-hidden />
            <p>{MENSAGENS_LEITURA[mensagem]}</p>
          </section>
        )}

        {etapa === 'conferir' && resultado && (
          <Conferir
            resultado={resultado}
            previa={previa}
            previaTexto={previaTexto}
            conferidoInicial={conferidoPor}
            rotina={rotina}
            onRotina={setRotina}
            onVoltar={voltar}
            onConfirmar={(meds, quem) => {
              setMedicamentos(meds)
              setConferidoPor(quem)
              setResultado((r) => ({ ...r, medicamentos: meds }))
              ir('mostra')
            }}
          />
        )}

        {etapa === 'mostra' && (
          <MeMostra
            medicamentos={medicamentos}
            onConcluir={(r) => {
              setDemonstracao(r)
              ir('cartao')
            }}
            onPular={() => ir('cartao')}
          />
        )}

        {etapa === 'cartao' && (
          <Cartao
            medicamentos={medicamentos}
            compartilhado={compartilhado}
            conferidoPor={conferidoPor}
            demonstracao={demonstracao}
            rotina={rotina}
            onNova={recomecar}
            onEditar={() => ir('conferir')}
            onMeMostra={() => ir('mostra')}
            onConferirRecebido={conferirCartaoRecebido}
          />
        )}
      </main>

      <footer className="rodape nao-imprimir">
        <div className="rodape-dentro">
          <p>
            O servidor do Receita Clara não guarda a foto: ela é enviada ao serviço de IA (Google ou Groq) só para ler a
            receita. Nome, CPF e dados do médico não vão para o cartão. Nesta versão de demonstração, use apenas dados
            fictícios.
          </p>
          <p>O Receita Clara não substitui orientação médica ou farmacêutica. Projeto do 1º Hackathon Tech Girls, Saúde Pública.</p>
        </div>
      </footer>
    </div>
  )
}
