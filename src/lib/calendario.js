// Gera um arquivo .ics com um lembrete diário para cada horário.
// Abre no app de agenda do celular (Google Agenda, Calendário do iPhone).
const pad = (n) => String(n).padStart(2, '0')

export function gerarLembretes(medicamentos) {
  const hoje = new Date()
  const dia = `${hoje.getFullYear()}${pad(hoje.getMonth() + 1)}${pad(hoje.getDate())}`
  const carimbo = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const eventos = []
  medicamentos.forEach((m, i) => {
    if (m.se_necessario) return
    m.horarios.forEach((h, j) => {
      const [hh, mm] = h.split(':')
      const intervalo = m.intervalo_dias || 1
      const base = `FREQ=DAILY;INTERVAL=${intervalo}`
      const regra = m.uso_continuo || !m.duracao_dias ? base : `${base};COUNT=${Math.max(1, Math.ceil(m.duracao_dias / intervalo))}`
      const inicio = primeiroDia(m.dia_semana)
      const titulo = `💊 ${m.nome}${m.quantidade_por_dose ? ` — ${m.quantidade_por_dose}` : ''}`
      eventos.push([
        'BEGIN:VEVENT',
        `UID:receita-clara-${dia}-${i}-${j}@receitaclara`,
        `DTSTAMP:${carimbo}`,
        `DTSTART:${inicio}T${hh}${mm}00`,
        'DURATION:PT10M',
        `RRULE:${regra}`,
        `SUMMARY:${escapar(titulo)}`,
        `DESCRIPTION:${escapar(m.instrucoes || 'Lembrete do Receita Clara')}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapar(titulo)}`, 'TRIGGER:PT0M', 'END:VALARM',
        'END:VEVENT',
      ].join('\r\n'))
    })
  })
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Receita Clara//PT-BR', 'CALSCALE:GREGORIAN', ...eventos, 'END:VCALENDAR'].join('\r\n')
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'lembretes-remedios.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

// Hoje, ou o próximo dia da semana pedido na receita (ex.: domingo).
const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
function primeiroDia(diaSemana) {
  const d = new Date()
  const alvo = DIAS.indexOf(diaSemana)
  if (alvo >= 0) d.setDate(d.getDate() + ((alvo - d.getDay() + 7) % 7))
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

const escapar = (t) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
