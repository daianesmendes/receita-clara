export const falaDisponivel = typeof window !== 'undefined' && 'speechSynthesis' in window

export function falar(texto, aoTerminar) {
  if (!falaDisponivel) return
  window.speechSynthesis.cancel()
  const fala = new SpeechSynthesisUtterance(texto)
  fala.lang = 'pt-BR'
  fala.rate = 0.9
  const voz = window.speechSynthesis.getVoices().find((v) => v.lang?.startsWith('pt-BR'))
  if (voz) fala.voice = voz
  fala.onend = () => aoTerminar?.()
  fala.onerror = () => aoTerminar?.()
  window.speechSynthesis.speak(fala)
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
