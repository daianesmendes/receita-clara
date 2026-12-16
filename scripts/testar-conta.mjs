// Testes da conta da receita. Uso: npm test
import assert from 'node:assert/strict'
import { contaDaReceita, dadosFaltando, unidadesPorVez } from '../src/lib/contaReceita.js'

let n = 0
const teste = (nome, fn) => { fn(); n++; console.log(`✓ ${nome}`) }
const base = { forma: 'capsula', intervalo_dias: 1, uso_continuo: false, se_necessario: false }

teste('lê quantas unidades por vez', () => {
  assert.equal(unidadesPorVez('1 cápsula'), 1)
  assert.equal(unidadesPorVez('meio comprimido'), 0.5)
  assert.equal(unidadesPorVez('½ cp'), 0.5)
  assert.equal(unidadesPorVez('1 e ½ cp'), 1.5)
  assert.equal(unidadesPorVez('1 e meio comprimido'), 1.5)
  assert.equal(unidadesPorVez('2 comprimidos'), 2)
  assert.equal(unidadesPorVez(''), null)
})
teste('a conta fecha (amoxicilina 8/8h por 7 dias, 21 cáps)', () => {
  const r = contaDaReceita({ ...base, quantidade_por_dose: '1 cápsula', horarios: ['06:00', '14:00', '22:00'], duracao_dias: 7, quantidade_receitada: 21, unidade_receitada: 'capsula' })
  assert.deepEqual(r, { bate: true, texto: 'A conta fecha: 3 por dia em 7 dias são 21 cápsulas, como na receita.' })
})
teste('a conta não fecha e não corrige sozinha', () => {
  const r = contaDaReceita({ ...base, forma: 'comprimido', quantidade_por_dose: '1 comprimido', horarios: ['08:00', '20:00'], duracao_dias: 5, quantidade_receitada: 6, unidade_receitada: 'comprimido' })
  assert.equal(r.bate, false)
  assert.match(r.texto, /são 10 comprimidos, mas a receita pede 6/)
})
teste('meio comprimido entra na conta', () => {
  const r = contaDaReceita({ ...base, forma: 'comprimido', quantidade_por_dose: '½ comprimido', horarios: ['08:00', '20:00'], duracao_dias: 10, quantidade_receitada: 10, unidade_receitada: 'comprimido' })
  assert.equal(r.bate, true)
})
teste('não faz a conta: uso contínuo, "se precisar", dado faltando ou unidade diferente', () => {
  const ok = { ...base, quantidade_por_dose: '1 cápsula', horarios: ['08:00'], duracao_dias: 7, quantidade_receitada: 7, unidade_receitada: 'capsula' }
  assert.equal(contaDaReceita({ ...ok, uso_continuo: true }), null)
  assert.equal(contaDaReceita({ ...ok, se_necessario: true }), null)
  assert.equal(contaDaReceita({ ...ok, duracao_dias: 0 }), null)
  assert.equal(contaDaReceita({ ...ok, quantidade_receitada: 0 }), null)
  assert.equal(contaDaReceita({ ...ok, unidade_receitada: 'frasco' }), null)
  assert.equal(contaDaReceita({ ...ok, intervalo_dias: 7 }), null)
})
teste('avisa o que falta, sem inventar', () => {
  assert.deepEqual(dadosFaltando({ quantidade_por_dose: '', horarios: ['08:00', '14:00', '20:00'], duracao_dias: 0 }), ['quanto usar de cada vez', 'por quantos dias'])
  assert.deepEqual(dadosFaltando({ quantidade_por_dose: '1 cp', horarios: ['08:00'], uso_continuo: true }), [])
  assert.deepEqual(dadosFaltando({ quantidade_por_dose: '1 cp', horarios: [], se_necessario: true }), [])
})

console.log(`\n${n} testes passaram`)
