// Conta da receita, feita em código (nunca pela IA):
// unidades por vez × vezes por dia × dias, comparada com a quantidade que a receita manda dispensar.
// Não corrige nada: só diz se bate ou pede conferência.

const normalizar = (t) => (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const UNIDADES = [
  { id: 'comprimido', padrao: /\b(comprimidos?|comp|cp|cps)\b/, singular: 'comprimido', plural: 'comprimidos' },
  { id: 'capsula', padrao: /\b(capsulas?|caps|cap)\b/, singular: 'cápsula', plural: 'cápsulas' },
  { id: 'sache', padrao: /\b(saches?|envelopes?)\b/, singular: 'sachê', plural: 'sachês' },
]

// "1 comprimido" -> 1, "meio comprimido" -> 0.5, "1 e ½ cp" -> 1.5, "2 caps" -> 2. Sem número claro: null.
export function unidadesPorVez(texto) {
  const t = normalizar(texto).replace(/½/g, ' 1/2 ').replace(/,/g, '.')
  let m
  if ((m = t.match(/(\d+)\s*(?:e\s*)?(?:meio|1\/2)/))) return Number(m[1]) + 0.5
  if (/\b(meio|meia)\b|^\s*1\/2/.test(t)) return 0.5
  if ((m = t.match(/(\d+(?:\.\d+)?)/))) return Number(m[1])
  if (/\b(um|uma)\b/.test(t)) return 1
  if (/\b(dois|duas)\b/.test(t)) return 2
  return null
}

export function unidadeDoTexto(texto) {
  const t = normalizar(texto)
  return UNIDADES.find((u) => u.padrao.test(t))?.id || null
}

const nomeDaUnidade = (id, n) => {
  const u = UNIDADES.find((x) => x.id === id)
  return n === 1 ? u.singular : u.plural
}
const numero = (n) => String(n).replace('.', ',')

/**
 * @returns null quando não dá para fazer a conta (uso contínuo, "se precisar", dado faltando, unidade diferente);
 *          senão { bate, texto }
 */
export function contaDaReceita(med) {
  if (med.uso_continuo || med.se_necessario) return null
  if ((med.intervalo_dias || 1) !== 1) return null
  const porVez = unidadesPorVez(med.quantidade_por_dose)
  const unidadeDose = unidadeDoTexto(med.quantidade_por_dose) || (['comprimido', 'capsula', 'sache'].includes(med.forma) ? med.forma : null)
  const vezes = med.horarios?.length || 0
  const dias = med.duracao_dias || 0
  const total = med.quantidade_receitada || 0
  const unidadeTotal = med.unidade_receitada || ''
  if (!porVez || !unidadeDose || !vezes || !dias || !total || unidadeTotal !== unidadeDose) return null

  const precisa = porVez * vezes * dias
  const por = porVez === 1 ? `${vezes} por dia` : `${numero(porVez)} ${nomeDaUnidade(unidadeDose, porVez)} ${vezes} ${vezes === 1 ? 'vez' : 'vezes'} por dia`
  const conta = `${por} em ${dias} ${dias === 1 ? 'dia' : 'dias'} são ${numero(precisa)} ${nomeDaUnidade(unidadeDose, precisa)}`
  if (Math.abs(precisa - total) < 0.001) return { bate: true, texto: `A conta fecha: ${conta}, como na receita.` }
  return {
    bate: false,
    texto: `A conta não fecha: ${conta}, mas a receita pede ${numero(total)}. Confira com quem receitou antes de continuar.`,
  }
}

/** O que falta na receita e precisa de aviso. Nunca inventa o valor. */
export function dadosFaltando(med) {
  const falta = []
  if (!normalizar(med.quantidade_por_dose)) falta.push('quanto usar de cada vez')
  if (!med.se_necessario && !med.uso_continuo && !med.duracao_dias) falta.push('por quantos dias')
  if (!med.se_necessario && !med.horarios?.length) falta.push('os horários')
  return falta
}
