import lista from '../data/farmacia-popular.json'

export const fonteFarmaciaPopular = { fonte: lista.fonte, aviso: lista.aviso, url: lista.url, atualizadoEm: lista.atualizadoEm }

const normalizar = (t) =>
  (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// "50 mg" -> ["50"], "0,25 mg/mL" -> ["0.25"], "875/125mg" -> ["875", "125"]
const numeros = (t) => (normalizar(t).replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) || []).map((n) => String(Number(n)))

/**
 * Procura o remédio no elenco oficial e confere a dosagem.
 * @returns null, ou { item, dose: 'confere' | 'diferente' | 'sem-dose' }
 */
export function buscarNaFarmaciaPopular(med) {
  const alvo = `${normalizar(med.principio_ativo)} ${normalizar(med.nome)}`
  const item = lista.itens.find((i) => alvo.includes(i.principio))
  if (!item) return null
  if (!item.doses) return { item, dose: 'confere' }
  const lidas = numeros(med.dosagem || med.nome)
  if (!lidas.length) return { item, dose: 'sem-dose' }
  return { item, dose: lidas.some((n) => item.doses.includes(n)) ? 'confere' : 'diferente' }
}

export const dosesDoPrograma = (item) => item.dosesTexto
