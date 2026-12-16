// Testes da comparação do "Me Mostra". Uso: npm test
import assert from 'node:assert/strict'
import { compararDemonstracao } from '../src/lib/meMostra.js'

const losartana = { id: 'l', nome: 'Losartana', horarios: ['08:00', '20:00'], se_necessario: false }
const sinva = { id: 's', nome: 'Sinvastatina', horarios: ['22:00'], se_necessario: false }
const dipirona = { id: 'd', nome: 'Dipirona', horarios: [], se_necessario: true }
const meds = [losartana, sinva, dipirona]
const certo = [
  { medId: 'l', zona: 'manha' }, { medId: 'l', zona: 'noite' }, { medId: 's', zona: 'dormir' }, { medId: 'd', zona: 'sos' },
]

let n = 0
const teste = (nome, fn) => { fn(); n++; console.log(`✓ ${nome}`) }
const textos = (colocacoes) => compararDemonstracao(meds, colocacoes).problemas.map((p) => p.texto)

teste('tudo certo, em qualquer ordem', () => {
  assert.equal(compararDemonstracao(meds, [...certo].reverse()).acertou, true)
})
teste('colocou a losartana duas vezes de manhã', () => {
  assert.deepEqual(textos([{ medId: 'l', zona: 'manha' }, { medId: 'l', zona: 'manha' }, certo[2], certo[3]]),
    ['Colocou Losartana de manhã, mas é à noite.'])
})
teste('esqueceu uma dose', () => {
  assert.deepEqual(textos([certo[0], certo[2], certo[3]]), ['Esqueceu Losartana à noite.'])
})
teste('dose a mais num período que não tem', () => {
  assert.deepEqual(textos([...certo, { medId: 's', zona: 'almoco' }]),
    ['Colocou Sinvastatina no almoço, mas não é para tomar no almoço.'])
})
teste('dose repetida no período certo', () => {
  assert.deepEqual(textos([...certo, { medId: 's', zona: 'dormir' }]),
    ['Colocou Sinvastatina 2 vezes na hora de dormir, mas é só 1 vez.'])
})
teste('não colocou o remédio em lugar nenhum', () => {
  assert.deepEqual(textos(certo.filter((c) => c.medId !== 's')), ['Não colocou Sinvastatina em nenhum horário.'])
})
teste('remédio de "se precisar" colocado com horário', () => {
  assert.deepEqual(textos([...certo.slice(0, 3), { medId: 'd', zona: 'manha' }]),
    ['Dipirona é só quando precisar, não tem horário fixo.'])
})
teste('remédio de horário colocado em "se precisar"', () => {
  assert.deepEqual(textos([certo[0], { medId: 'l', zona: 'sos' }, certo[2], certo[3]]),
    ['Losartana tem horário certo: não é só quando precisar.', 'Esqueceu Losartana à noite.'])
})
teste('vários erros ao mesmo tempo', () => {
  assert.equal(compararDemonstracao(meds, []).problemas.length, 3)
})

console.log(`\n${n} testes passaram`)
