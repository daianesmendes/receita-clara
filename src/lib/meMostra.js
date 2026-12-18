// "Me Mostra": compara quando a pessoa diz que toma cada remédio com o que a receita pede.
// Regras simples e testadas (scripts/testar-me-mostra.mjs). Não usa IA.
import { PERIODOS, periodoDe, horaCurta, ritmo } from './horarios.js'

// Os seis momentos da faixa do dia e, para remédio "se precisar", a zona "sos".
export const ZONAS = [
  // "hora" lê o momento na hora em que é usada: muda quando a rotina da pessoa muda.
  ...PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo, get hora() { return p.hora } })),
  { id: 'sos', rotulo: 'Só quando precisar', hora: '' },
]

const NO_PERIODO = { ...Object.fromEntries(PERIODOS.map((p) => [p.id, p.no])), sos: 'em "só quando precisar"' }
const vezes = (n) => (n === 1 ? '1 vez' : `${n} vezes`)

// { cafe: 1, janta: 1 } a partir dos horários conferidos
export function esperadoDoRemedio(med) {
  if (med.se_necessario) return { sos: 1 }
  const contagem = {}
  med.horarios.forEach((h) => {
    const id = periodoDe(h).id
    contagem[id] = (contagem[id] || 0) + 1
  })
  return contagem
}

/**
 * Um remédio por vez: compara os momentos marcados com os da receita.
 * @returns { certo, faltou: [zonas], sobrou: [zonas] }
 */
export function conferirRemedio(med, marcados) {
  const esperado = Object.keys(esperadoDoRemedio(med))
  const faltou = esperado.filter((z) => !marcados.includes(z))
  const sobrou = marcados.filter((z) => !esperado.includes(z))
  return { certo: !faltou.length && !sobrou.length, faltou, sobrou }
}

// "às 7h (ao acordar) e às 20h (na janta)": mostra a hora real da receita, sem arredondar.
export function quandoTomar(med) {
  if (med.se_necessario) return 'só quando precisar'
  const partes = [...med.horarios].map((h) => {
    const p = periodoDe(h)
    return h === p.referencia ? `${p.no}, às ${horaCurta(h)}` : `às ${horaCurta(h)}, ${p.no}`
  })
  return partes.length > 1 ? `${partes.slice(0, -1).join('; ')} e ${partes.at(-1)}` : partes[0] || ''
}

// Frase de reforço depois de acertar: "Duas vezes por dia, por 7 dias."
export function resumoDoRemedio(med) {
  if (med.se_necessario) return 'Só quando precisar, como o médico explicou.'
  const n = med.horarios.length
  const porExtenso = ['', 'Uma vez', 'Duas vezes', 'Três vezes', 'Quatro vezes', 'Cinco vezes', 'Seis vezes'][n] || `${n} vezes`
  const base = ritmo(med) || `${porExtenso} por dia`
  const fim = med.uso_continuo ? ', todos os dias, sem parar.' : med.duracao_dias ? `, por ${med.duracao_dias} ${med.duracao_dias === 1 ? 'dia' : 'dias'}.` : '.'
  return base.charAt(0).toUpperCase() + base.slice(1) + fim
}

// Explicação sem tom de bronca, para quando a pessoa se confundiu.
// Frequência em palavras simples, calculada dos horários (não do texto abreviado da receita, como "8/8h").
export function frequenciaSimples(med) {
  const min = (med.horarios || []).map((h) => {
    const [hh, mm] = h.split(':').map(Number)
    return hh * 60 + (mm || 0)
  }).sort((a, b) => a - b)
  const n = min.length
  if (n >= 2) {
    const passo = 1440 / n
    const igual = min.every((m, i) => ((min[(i + 1) % n] - m + 1440) % 1440 || 1440) === passo)
    if (igual && passo % 60 === 0) return `de ${passo / 60} em ${passo / 60} horas`
  }
  return `${vezes(n)} por dia`
}

export function explicarRemedio(med) {
  if (med.se_necessario) return `${med.nome} não tem hora certa: é só quando precisar.`
  const r = ritmo(med)
  return `${med.nome} é ${frequenciaSimples(med)}${r ? `, ${r}` : ''}: ${quandoTomar(med)}.`
}

function contar(colocacoes, medId) {
  const contagem = {}
  colocacoes.filter((c) => c.medId === medId).forEach((c) => (contagem[c.zona] = (contagem[c.zona] || 0) + 1))
  return contagem
}

/**
 * Todos os remédios de uma vez (usado no resumo final e nos testes).
 * @param colocacoes [{ medId, zona }]
 * @returns { acertou, problemas: [{ medId, texto }] }
 */
export function compararDemonstracao(meds, colocacoes) {
  const problemas = []

  for (const med of meds) {
    const nome = med.nome
    const esperado = esperadoDoRemedio(med)
    const colocado = contar(colocacoes, med.id)
    const zonas = new Set([...Object.keys(esperado), ...Object.keys(colocado)])
    const faltando = []
    const sobrando = []
    zonas.forEach((z) => {
      const dif = (esperado[z] || 0) - (colocado[z] || 0)
      for (let i = 0; i < Math.abs(dif); i++) (dif > 0 ? faltando : sobrando).push(z)
    })
    if (!faltando.length && !sobrando.length) continue

    const totalColocado = Object.values(colocado).reduce((a, b) => a + b, 0)
    if (totalColocado === 0) {
      problemas.push({ medId: med.id, texto: `Não colocou ${nome} em nenhum horário.` })
      continue
    }
    if (med.se_necessario) {
      problemas.push({ medId: med.id, texto: `${nome} é só quando precisar, não tem horário fixo.` })
      continue
    }
    if (sobrando.includes('sos')) {
      problemas.push({ medId: med.id, texto: `${nome} tem horário certo: não é só quando precisar.` })
      sobrando.splice(sobrando.indexOf('sos'), 1)
    }
    while (faltando.length && sobrando.length) {
      const errado = sobrando.shift()
      const certo = faltando.shift()
      problemas.push({ medId: med.id, texto: `Colocou ${nome} ${NO_PERIODO[errado]}, mas é ${NO_PERIODO[certo]}.` })
    }
    const aMais = {}
    sobrando.forEach((z) => (aMais[z] = (aMais[z] || 0) + 1))
    Object.keys(aMais).forEach((z) => {
      const certo = esperado[z] || 0
      problemas.push({
        medId: med.id,
        texto: certo
          ? `Colocou ${nome} ${vezes(colocado[z])} ${NO_PERIODO[z]}, mas é só ${vezes(certo)}.`
          : `Colocou ${nome} ${NO_PERIODO[z]}, mas não é para tomar ${NO_PERIODO[z]}.`,
      })
    })
    const esquecidas = new Set(faltando)
    esquecidas.forEach((z) => problemas.push({ medId: med.id, texto: `Esqueceu ${nome} ${NO_PERIODO[z]}.` }))
  }

  return { acertou: problemas.length === 0, problemas }
}
