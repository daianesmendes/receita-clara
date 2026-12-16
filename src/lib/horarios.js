// Os seis momentos da faixa do dia (redesenho). "hora" é a hora de referência mostrada na tela;
// "ate" é até quando (em minutos do dia) um horário da receita conta como aquele momento.
export const PERIODOS = [
  { id: 'acordar', rotulo: 'Ao acordar', hora: '6h', no: 'ao acordar', ate: 7 * 60 + 30 },
  { id: 'cafe', rotulo: 'Café da manhã', hora: '8h', no: 'no café da manhã', ate: 10 * 60 },
  { id: 'almoco', rotulo: 'Almoço', hora: '12h', no: 'no almoço', ate: 13 * 60 },
  { id: 'tarde', rotulo: 'Tarde', hora: '14h', no: 'à tarde', ate: 17 * 60 },
  { id: 'janta', rotulo: 'Janta', hora: '20h', no: 'na janta', ate: 21 * 60 },
  { id: 'cama', rotulo: 'Na cama', hora: '22h', no: 'na hora de dormir', ate: 5 * 60 },
]

// Momento do dia de um horário "HH:MM". Madrugada (antes das 5h) conta como "na cama".
export function periodoDe(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  const min = h * 60 + m
  if (min < 5 * 60) return PERIODOS[5]
  return PERIODOS.find((p) => p.id !== 'cama' && min < p.ate) || PERIODOS[5]
}

// "08:00" -> "8h", "07:30" -> "7h30"
export function horaCurta(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

// Ordena horários começando às 05:00 (madrugada vai para o fim do dia).
export function ordemDoDia(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return ((h + 24 - 5) % 24) * 60 + m
}

// "20:00" -> "8 da noite", "12:30" -> "meio-dia e meia"
export function horaFalada(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  let base
  if (h === 0) base = 'meia-noite'
  else if (h === 12) base = 'meio-dia'
  else {
    const h12 = h > 12 ? h - 12 : h
    const parte = h < 12 ? 'da manhã' : h < 18 ? 'da tarde' : 'da noite'
    const minutos = m === 0 ? '' : m === 30 ? ' e meia' : ` e ${m}`
    return `${h12}${minutos} ${parte}`
  }
  return m === 0 ? base : m === 30 ? `${base} e meia` : `${base} e ${m}`
}

// "às 8 da manhã", "ao meio-dia", "à meia-noite"
export function comPreposicao(hhmm) {
  const falada = horaFalada(hhmm)
  if (falada.startsWith('meio-dia')) return `ao ${falada}`
  if (falada.startsWith('meia-noite')) return `à ${falada}`
  return `às ${falada}`
}

function juntar(lista) {
  if (lista.length <= 1) return lista.join('')
  return `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`
}

export const DIAS_SEMANA = [
  ['domingo', 'domingo'], ['segunda', 'segunda-feira'], ['terca', 'terça-feira'], ['quarta', 'quarta-feira'],
  ['quinta', 'quinta-feira'], ['sexta', 'sexta-feira'], ['sabado', 'sábado'],
]

// "1 vez por semana, no domingo", "dia sim, dia não"… ou null quando é todo dia.
export function ritmo(med) {
  const n = med.intervalo_dias || 1
  if (n === 1) return null
  if (n === 2) return 'dia sim, dia não'
  if (n === 7) {
    const dia = DIAS_SEMANA.find(([id]) => id === med.dia_semana)?.[1]
    if (!dia) return '1 vez por semana'
    return `1 vez por semana, ${dia === 'domingo' || dia === 'sábado' ? 'no' : 'na'} ${dia}`
  }
  return `a cada ${n} dias`
}

// Frase simples, montada só com o que foi conferido. Não passa pela IA.
export function fraseDoRemedio(med) {
  const qtd = med.quantidade_por_dose || 'a dose indicada'
  const nome = med.nome || 'este remédio'
  const partes = []
  if (med.se_necessario) {
    partes.push(`Use ${qtd} de ${nome} só quando precisar, como o médico explicou.`)
  } else if (med.horarios.length) {
    const horas = [...med.horarios].sort((a, b) => ordemDoDia(a) - ordemDoDia(b)).map(comPreposicao)
    const r = ritmo(med)
    const vezes = r || (med.horarios.length === 1 ? '1 vez por dia' : `${med.horarios.length} vezes por dia`)
    partes.push(`Tome ${qtd} de ${nome}, ${vezes}: ${juntar(horas)}.`)
    if (r) partes.push('Atenção: não é todo dia.')
  } else {
    partes.push(`Tome ${qtd} de ${nome}.`)
  }
  if (med.instrucoes) partes.push(primeiraMaiuscula(med.instrucoes.replace(/\.$/, '')) + '.')
  if (med.uso_continuo) partes.push('É de uso contínuo: não pare sem falar com o médico.')
  else if (med.duracao_dias > 0) partes.push(`Use por ${med.duracao_dias} ${med.duracao_dias === 1 ? 'dia' : 'dias'}.`)
  return partes.join(' ')
}

function primeiraMaiuscula(t) {
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const compacto = (t) => (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '')

// "Losartana 50 mg", sem repetir a dosagem quando ela já está no nome ("Soro fisiológico 0,9%").
export function nomeComDose(m) {
  return m.dosagem && !compacto(m.nome).includes(compacto(m.dosagem)) ? `${m.nome} ${m.dosagem}` : m.nome
}

// Horas reais da receita que não são a hora de referência do momento: { janta: '18h' }.
export function horasForaDaFaixa(med) {
  const fora = {}
  for (const h of med.horarios || []) {
    const p = periodoDe(h)
    const referencia = `${p.hora.replace('h', '').padStart(2, '0')}:00`
    if (h !== referencia) fora[p.id] = fora[p.id] ? `${fora[p.id]} e ${horaCurta(h)}` : horaCurta(h)
  }
  return fora
}
