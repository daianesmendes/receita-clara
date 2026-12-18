// Os seis momentos da faixa do dia (redesenho). A hora de cada um vem da rotina da pessoa
// (padrão: acorda 6h, café 8h, almoço 12h, janta 20h, dorme 22h); a tarde fica 2h depois do almoço.
// "fracao" diz onde fica a divisa com o próximo momento (0,75 entre 6h e 8h = 7h30).
export const ROTINA_PADRAO = { acordar: '06:00', cafe: '08:00', almoco: '12:00', janta: '20:00', cama: '22:00' }
export const PERIODOS = [
  { id: 'acordar', rotulo: 'Ao acordar', no: 'ao acordar', fracao: 0.75 },
  { id: 'cafe', rotulo: 'Café da manhã', no: 'no café da manhã', fracao: 0.5 },
  { id: 'almoco', rotulo: 'Almoço', no: 'no almoço', fracao: 0.5 },
  { id: 'tarde', rotulo: 'Tarde', no: 'à tarde', fracao: 0.5 },
  { id: 'janta', rotulo: 'Janta', no: 'na janta', fracao: 0.5 },
  { id: 'cama', rotulo: 'Na cama', no: 'na hora de dormir' },
]

const doisDigitos = (n) => String(n).padStart(2, '0')
const paraHHMM = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${doisDigitos(Math.floor(m / 60))}:${doisDigitos(m % 60)}`
}
const emMinutos = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}

// Hora de referência de cada momento ("HH:MM") para uma rotina.
export function referencias(rotina = ROTINA_PADRAO) {
  const r = { ...ROTINA_PADRAO, ...rotina }
  const almoco = emMinutos(r.almoco)
  const janta = emMinutos(r.janta)
  // Tarde: 2h depois do almoço, mas nunca colada na janta.
  const tarde = janta - almoco >= 4 * 60 ? almoco + 2 * 60 : almoco + (janta - almoco) / 2
  return { acordar: r.acordar, cafe: r.cafe, almoco: r.almoco, tarde: paraHHMM(tarde), janta: r.janta, cama: r.cama }
}

// Minutos desde 1h antes de acordar: a madrugada fica no fim do dia.
let inicioDoDia = emMinutos(ROTINA_PADRAO.acordar) - 60
const relativo = (hhmm) => (emMinutos(hhmm) - inicioDoDia + 1440) % 1440

// Aplica a rotina da pessoa: muda a hora de cada momento e as divisas entre eles.
export function definirRotina(rotina = ROTINA_PADRAO) {
  const refs = referencias(rotina)
  inicioDoDia = emMinutos(refs.acordar) - 60
  PERIODOS.forEach((p, i) => {
    p.referencia = refs[p.id] // "08:00"
    p.hora = horaCurta(p.referencia) // "8h"
    const prox = PERIODOS[i + 1]
    p.divisa = prox ? relativo(refs[p.id]) + (relativo(refs[prox.id]) - relativo(refs[p.id])) * p.fracao : 1440
  })
}

// A rotina está em ordem (acorda < café < almoço < janta < dorme)?
export function rotinaEmOrdem(rotina) {
  const r = { ...ROTINA_PADRAO, ...rotina }
  const ini = emMinutos(r.acordar) - 60
  const rel = ['acordar', 'cafe', 'almoco', 'janta', 'cama'].map((k) => (emMinutos(r[k]) - ini + 1440) % 1440)
  return rel.every((v, i) => i === 0 || v > rel[i - 1])
}

// Horários igualmente espaçados ("de 8 em 8 horas")?
export function intervaloRegular(horarios) {
  const min = (horarios || []).map(emMinutos).sort((a, b) => a - b)
  const n = min.length
  if (n < 2) return false
  const passo = 1440 / n
  return min.every((m, i) => ((min[(i + 1) % n] - m + 1440) % 1440 || 1440) === passo)
}

// Orientação ligada a refeição ("após refeição", "em jejum", "no café"): a dose segue a refeição.
const LIGADO_A_REFEICAO = /refei|comer|comida|caf[eé]|almo[cç]|jant|jejum|est[oô]mago/i

// A rotina mudou: os remédios "de X em X horas" começam quando a pessoa acorda e mantêm o intervalo;
// os outros, e os que têm orientação de refeição, seguem o momento a que estavam ligados.
export function ajustarARotina(meds, antiga, nova) {
  const de = referencias(antiga)
  const para = referencias(nova)
  const atraso = emMinutos(para.acordar) - emMinutos(de.acordar)
  const ligado = Object.fromEntries(Object.entries(de).map(([id, h]) => [h, id]))
  return meds.map((m) => {
    if (m.se_necessario || !m.horarios?.length) return m
    const comRefeicao = LIGADO_A_REFEICAO.test(`${m.instrucoes || ''} ${m.frequencia_texto || ''}`)
    if (!comRefeicao && intervaloRegular(m.horarios)) return { ...m, horarios: m.horarios.map((h) => paraHHMM(emMinutos(h) + atraso)) }
    return { ...m, horarios: m.horarios.map((h) => (ligado[h] ? para[ligado[h]] : h)) }
  })
}

// Momento do dia de um horário "HH:MM", pela rotina da pessoa.
export function periodoDe(hhmm) {
  const min = relativo(hhmm)
  return PERIODOS.find((p) => min < p.divisa) || PERIODOS[5]
}

// "08:00" -> "8h", "07:30" -> "7h30"
export function horaCurta(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

// Ordena horários começando 1h antes de acordar (a madrugada vai para o fim do dia).
export function ordemDoDia(hhmm) {
  return relativo(hhmm)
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
    if (h !== p.referencia) fora[p.id] = fora[p.id] ? `${fora[p.id]} e ${horaCurta(h)}` : horaCurta(h)
  }
  return fora
}

definirRotina(ROTINA_PADRAO)
