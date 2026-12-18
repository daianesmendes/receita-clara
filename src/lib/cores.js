// Cores bem diferentes entre si, para combinar com a caixinha do remédio.
// As três primeiras vêm do redesenho; as outras seguem o mesmo traço chapado.
export const CORES = ['#2F6FDB', '#E8641B', '#3FB6A8', '#D6457A', '#8E5BD9', '#7A9A1E', '#B5651D', '#0F7F8C']
export const corDoIndice = (i) => CORES[i % CORES.length]

// Cores de remédio de verdade, para o desenho ficar parecido com o comprimido que a pessoa tem em casa.
export const CORES_REAIS = [
  ['#FFFFFF', 'branco'], ['#FFD23F', 'amarelo'], ['#E8641B', 'laranja'], ['#F29BB8', 'rosa'], ['#D33A2C', 'vermelho'],
  ['#2F6FDB', 'azul'], ['#3FB6A8', 'verde'], ['#8E5BD9', 'roxo'], ['#8B5A2B', 'marrom'],
]
const NOMES = { ...Object.fromEntries(CORES_REAIS), '#0F7F8C': 'verde', '#7A9A1E': 'verde', '#B5651D': 'marrom', '#D6457A': 'rosa' }
export const nomeDaCor = (cor) => NOMES[(cor || '').toUpperCase()] || ''

export const gerarId = () => Math.random().toString(36).slice(2, 10)

// "a cápsula azul", "o comprimido branco comprido". A cor só entra quando quem conferiu escolheu a cor real.
const ARTIGO_FORMA = {
  comprimido: ['o comprimido', 'm'], capsula: ['a cápsula', 'f'], gotas: ['as gotas', 'fp'], xarope: ['o xarope', 'm'],
  inalador: ['a bombinha', 'f'], spray_nasal: ['o spray de nariz', 'm'], colirio: ['o colírio', 'm'], injecao: ['a injeção', 'f'],
  pomada: ['a pomada', 'f'], sache: ['o sachê', 'm'],
}
const FLEXIONA = { branco: 'branca', amarelo: 'amarela', vermelho: 'vermelha', roxo: 'roxa' }
export function descreverRemedio(med) {
  const [nome, genero] = ARTIGO_FORMA[med.forma] || []
  if (!nome) return ''
  let cor = med.cor_real ? nomeDaCor(med.cor) : ''
  if (cor && genero?.startsWith('f')) cor = FLEXIONA[cor] || cor
  if (cor && genero === 'fp') cor = `${cor}s`
  const formato = med.forma === 'comprimido' && med.cor_real ? (med.formato === 'comprido' ? ' comprido' : ' redondo') : ''
  return [nome, cor].filter(Boolean).join(' ') + formato
}
