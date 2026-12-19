export const falaDisponivel = typeof window !== 'undefined' && 'speechSynthesis' in window

// Abreviações de receita que a voz leria errado ("8/8h" vira "oito barra oito agá").
export function paraFala(texto) {
  return (texto || '')
    .replace(/(\d+)\s*e\s*(?:½|1\/2)/g, '$1 e meio')
    .replace(/½|\b1\/2\b/g, 'meio')
    .replace(/(?:de\s+)?(\d+)\s*\/\s*(\d+)\s*h(?:oras)?\b/gi, 'de $1 em $2 horas')
    .replace(/(\d+(?:,\d+)?)\s*mg\b/gi, '$1 miligramas')
    .replace(/(\d+(?:,\d+)?)\s*mcg\b/gi, '$1 microgramas')
    .replace(/(\d+(?:,\d+)?)\s*ml\b/gi, '$1 mililitros')
    .replace(/\b(\d+)\s*x\s*(ao|por)\b/gi, (_, n, p) => `${n} ${n === '1' ? 'vez' : 'vezes'} ${p}`)
    .replace(/(\d+)\s*cps?\b\.?/gi, (_, n) => `${n} ${n === '1' ? 'comprimido' : 'comprimidos'}`)
    .replace(/\bcps?\b\.?/gi, 'comprimido')
    .replace(/(\d+)\s*cáps\b\.?/gi, (_, n) => `${n} ${n === '1' ? 'cápsula' : 'cápsulas'}`)
    .replace(/\bcáps\b\.?/gi, 'cápsula')
    .replace(/\bVO\b/g, 'pela boca')
}

// O iPhone só libera a voz depois de um toque, e às vezes descarta a fala que vem logo depois de um "cancelar".
// Por isso: o primeiro toque em qualquer lugar libera a voz, só cancelamos quando algo está falando,
// e guardamos a fala atual numa variável (senão o Safari pode apagá-la antes de terminar).
let atual = null

function liberarVoz() {
  if (!falaDisponivel) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  window.speechSynthesis.speak(u)
}
if (falaDisponivel && typeof document !== 'undefined') {
  const uma = { once: true, capture: true }
  document.addEventListener('touchend', liberarVoz, uma)
  document.addEventListener('click', liberarVoz, uma)
}

export function falar(texto, aoTerminar) {
  if (!falaDisponivel) return
  const s = window.speechSynthesis
  const fala = new SpeechSynthesisUtterance(paraFala(texto))
  fala.lang = 'pt-BR'
  fala.rate = 0.9
  const voz = s.getVoices().find((v) => v.lang?.startsWith('pt-BR'))
  if (voz) fala.voice = voz
  fala.onend = () => aoTerminar?.()
  fala.onerror = () => aoTerminar?.()
  atual = fala
  const ocupada = s.speaking || s.pending
  if (ocupada) s.cancel()
  s.resume()
  if (ocupada) setTimeout(() => atual === fala && s.speak(fala), 80)
  else s.speak(fala)
}

export function pararFala() {
  if (falaDisponivel) window.speechSynthesis.cancel()
}

// Voz automática (a que fala sozinha no Me Mostra). Os botões de "Ouvir" sempre funcionam.
// A escolha fica lembrada no aparelho, para quem usa o app no posto ou na farmácia.
const CHAVE = 'receita-clara:voz-automatica'

export function vozAutomaticaLigada() {
  try {
    return localStorage.getItem(CHAVE) !== 'desligada'
  } catch {
    return true
  }
}

export function definirVozAutomatica(ligada) {
  try {
    localStorage.setItem(CHAVE, ligada ? 'ligada' : 'desligada')
  } catch {
    // sem armazenamento (navegação privada antiga): vale só nesta visita
  }
  if (!ligada) pararFala()
}

export function falarSozinho(texto) {
  if (vozAutomaticaLigada()) falar(texto)
}
