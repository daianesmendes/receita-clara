import { periodoDe, ordemDoDia } from './horarios.js'
import { unidadesPorVez, unidadeDoTexto } from './contaReceita.js'

const CONTAVEIS = ['comprimido', 'capsula', 'sache']

// Quantos desenhar por dose: só para o que se conta (comprimido, cápsula, sachê), de ½ até 4.
// Gotas, mL e jatos não viram desenho: continuam com o número escrito.
export function unidadesDesenhaveis(med) {
  const unidade = unidadeDoTexto(med.quantidade_por_dose) || (CONTAVEIS.includes(med.forma) ? med.forma : null)
  if (!unidade || !CONTAVEIS.includes(med.forma)) return null
  const n = unidadesPorVez(med.quantidade_por_dose)
  if (!n || n > 4 || (n * 2) % 1 !== 0) return null
  return n
}


// Tabela para marcar com X: um quadradinho por dose, só para remédios com fim.
// Quando acabam os quadradinhos, acabou o remédio. Retorna null quando não cabe uma tabela.
export const MAX_DIAS_TABELA = 31

export function tabelaDeMarcar(med) {
  if (med.uso_continuo || med.se_necessario || med.perguntar_farmacia) return null
  const dias = med.duracao_dias || 0
  const horarios = [...(med.horarios || [])].sort((a, b) => ordemDoDia(a) - ordemDoDia(b))
  if (!dias || !horarios.length || dias > MAX_DIAS_TABELA) return null
  const passo = med.intervalo_dias || 1
  const diasDeTomar = []
  for (let d = 1; d <= dias; d += passo) diasDeTomar.push(d)
  return {
    dias: diasDeTomar,
    linhas: horarios.map((h) => ({ hora: h, periodo: periodoDe(h) })),
    total: diasDeTomar.length * horarios.length,
  }
}

// Divide os dias em semanas: uma linha de quadradinhos por semana, que cabe até no celular.
export function emBlocos(lista, tamanho = 7) {
  const blocos = []
  for (let i = 0; i < lista.length; i += tamanho) blocos.push(lista.slice(i, i + tamanho))
  return blocos
}
