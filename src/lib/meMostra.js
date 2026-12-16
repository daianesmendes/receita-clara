// "Me Mostra": compara como a paciente montou o dia com o que a receita pede.
// Regras simples e testadas (scripts/testar-me-mostra.mjs). Não usa IA.
import { PERIODOS, periodoDe } from './horarios.js'

export const ZONAS = [
  ...PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo, icone: p.icone })),
  { id: 'sos', rotulo: 'Só quando precisar', icone: '🆘' },
]

const NO_PERIODO = {
  manha: 'de manhã', almoco: 'no almoço', tarde: 'à tarde', noite: 'à noite',
  dormir: 'na hora de dormir', sos: 'em "só quando precisar"',
}

const vezes = (n) => (n === 1 ? '1 vez' : `${n} vezes`)

// { manha: 1, noite: 1 } a partir dos horários conferidos
export function esperadoDoRemedio(med) {
  if (med.se_necessario) return { sos: 1 }
  const contagem = {}
  med.horarios.forEach((h) => {
    const id = periodoDe(h).id
    contagem[id] = (contagem[id] || 0) + 1
  })
  return contagem
}

function contar(colocacoes, medId) {
  const contagem = {}
  colocacoes.filter((c) => c.medId === medId).forEach((c) => (contagem[c.zona] = (contagem[c.zona] || 0) + 1))
  return contagem
}

/**
 * @param meds remédios conferidos
 * @param colocacoes [{ medId, zona }] o que a paciente arrastou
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

    // Lugar trocado: sobrou num período e faltou em outro.
    while (faltando.length && sobrando.length) {
      const errado = sobrando.shift()
      const certo = faltando.shift()
      problemas.push({ medId: med.id, texto: `Colocou ${nome} ${NO_PERIODO[errado]}, mas é ${NO_PERIODO[certo]}.` })
    }
    // Doses a mais.
    const aMais = {}
    sobrando.forEach((z) => (aMais[z] = (aMais[z] || 0) + 1))
    Object.entries(aMais).forEach(([z]) => {
      const certo = esperado[z] || 0
      problemas.push({
        medId: med.id,
        texto: certo
          ? `Colocou ${nome} ${vezes(colocado[z])} ${NO_PERIODO[z]}, mas é só ${vezes(certo)}.`
          : `Colocou ${nome} ${NO_PERIODO[z]}, mas não é para tomar ${NO_PERIODO[z]}.`,
      })
    })
    // Doses esquecidas.
    const esquecidas = {}
    faltando.forEach((z) => (esquecidas[z] = (esquecidas[z] || 0) + 1))
    Object.keys(esquecidas).forEach((z) => {
      problemas.push({ medId: med.id, texto: `Esqueceu ${nome} ${NO_PERIODO[z]}.` })
    })
  }

  return { acertou: problemas.length === 0, problemas }
}
