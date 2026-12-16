import { useEffect, useState } from 'react'
import Inicio from './components/Inicio'
import Conferir from './components/Conferir'
import Cartao from './components/Cartao'
import MeMostra from './components/MeMostra'
import { lerReceita } from './lib/api'
import { prepararImagem } from './lib/imagem'
import { decodificarCartao } from './lib/compartilhar'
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
  const [medicamentos, setMedicamentos] = useState(doLink ? comIdECor(doLink.medicamentos) : [])
  const [compartilhado, setCompartilhado] = useState(Boolean(doLink))
  const [conferidoPor, setConferidoPor] = useState(doLink?.meta.conferidoPor || null)
  const [demonstracao, setDemonstracao] = useState(doLink?.meta.demonstracao || null)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState(0)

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
      setDemonstracao(null)
      setEtapa('conferir')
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
        return { imagem: img.base64, tipo: img.tipo }
      },
      () => (typeof fonte === 'string' ? leituraSalva(fonte) : null),
    )

  const lerTexto = (texto) =>
    ler(async () => {
      setPrevia(null)
      return { texto }
    })

  const recomecar = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setCompartilhado(false)
    setResultado(null)
    setMedicamentos([])
    setConferidoPor(null)
    setDemonstracao(null)
    setPrevia(null)
    setEtapa('inicio')
  }

  // Farmacêutico ou agente abre o QR de um cartão ainda não conferido e confere na hora.
  const conferirCartaoRecebido = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    // O link não leva os dados da leitura da IA: o profissional confere direto com a receita em papel.
    const meds = medicamentos.map((m) => ({
      ...m, confianca: 'alta', motivo_duvida: '', trecho_original: '', manual: true,
      intervalo_dias: m.intervalo_dias || 1, dia_semana: m.dia_semana || '', principio_ativo: m.principio_ativo || '',
    }))
    setResultado({ eh_receita: true, legibilidade: 'boa', observacoes_gerais: '', medicamentos: meds })
    setCompartilhado(false)
    setPrevia(null)
    setEtapa('conferir')
  }

  return (
    <div className="app">
      <header className="topo nao-imprimir">
        <button className="marca" onClick={recomecar} aria-label="Receita Clara, voltar ao início">
          <span className="marca-icone" aria-hidden>💊</span> Receita <strong>Clara</strong>
        </button>
      </header>

      <main>
        {etapa === 'inicio' && <Inicio
            onImagem={lerImagem}
            onTexto={lerTexto}
            onManual={() => {
              setPrevia(null)
              setConferidoPor(null)
              setDemonstracao(null)
              setResultado({ eh_receita: true, legibilidade: 'boa', observacoes_gerais: '', medicamentos: [] })
              setEtapa('conferir')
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
            conferidoInicial={conferidoPor}
            onVoltar={() => setEtapa('inicio')}
            onConfirmar={(meds, quem) => {
              setMedicamentos(meds)
              setConferidoPor(quem)
              setResultado((r) => ({ ...r, medicamentos: meds }))
              setEtapa('mostra')
            }}
          />
        )}

        {etapa === 'mostra' && (
          <MeMostra
            medicamentos={medicamentos}
            onConcluir={(r) => {
              setDemonstracao(r)
              setEtapa('cartao')
            }}
            onPular={() => setEtapa('cartao')}
          />
        )}

        {etapa === 'cartao' && (
          <Cartao
            medicamentos={medicamentos}
            compartilhado={compartilhado}
            conferidoPor={conferidoPor}
            demonstracao={demonstracao}
            onNova={recomecar}
            onEditar={() => setEtapa('conferir')}
            onMeMostra={() => setEtapa('mostra')}
            onConferirRecebido={conferirCartaoRecebido}
          />
        )}
      </main>

      <footer className="rodape nao-imprimir">
        <p>
          Receita Clara não substitui orientação médica ou farmacêutica. Projeto do 1º Hackathon Tech Girls · Saúde Pública.
          Todos os exemplos usam dados fictícios.
        </p>
      </footer>
    </div>
  )
}
