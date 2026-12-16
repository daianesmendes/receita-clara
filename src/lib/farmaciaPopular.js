import lista from '../data/farmacia-popular.json'

export const fonteFarmaciaPopular = { fonte: lista.fonte, aviso: lista.aviso }

const normalizar = (t) =>
  (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

// Procura o princípio ativo do remédio na lista do programa.
export function buscarNaFarmaciaPopular(med) {
  const alvo = `${normalizar(med.principio_ativo)} ${normalizar(med.nome)}`
  return lista.itens.find((item) => alvo.includes(item.principio)) || null
}
