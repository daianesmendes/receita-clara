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
