// Testes da comparação do "Me Mostra". Uso: npm test
import assert from 'node:assert/strict'
import { compararDemonstracao, conferirRemedio, quandoTomar, resumoDoRemedio, frequenciaSimples, explicarRemedio } from '../src/lib/meMostra.js'
import { paraFala } from '../src/lib/fala.js'
import { descreverRemedio } from '../src/lib/cores.js'
import { unidadesDesenhaveis, tabelaDeMarcar } from '../src/lib/marcar.js'
import { simboloDe, simboloDoIndice } from '../src/lib/simbolos.js'
import { horasForaDaFaixa, nomeComDose, definirRotina, ajustarARotina, periodoDe, PERIODOS, ROTINA_PADRAO, rotinaEmOrdem } from '../src/lib/horarios.js'

const losartana = { id: 'l', nome: 'Losartana', horarios: ['08:00', '20:00'], se_necessario: false }
const sinva = { id: 's', nome: 'Sinvastatina', horarios: ['22:00'], se_necessario: false }
const dipirona = { id: 'd', nome: 'Dipirona', horarios: [], se_necessario: true }
const meds = [losartana, sinva, dipirona]
const certo = [
  { medId: 'l', zona: 'cafe' }, { medId: 'l', zona: 'janta' }, { medId: 's', zona: 'cama' }, { medId: 'd', zona: 'sos' },
]

let n = 0
const teste = (nome, fn) => { fn(); n++; console.log(`✓ ${nome}`) }
const textos = (colocacoes) => compararDemonstracao(meds, colocacoes).problemas.map((p) => p.texto)

teste('tudo certo, em qualquer ordem', () => {
  assert.equal(compararDemonstracao(meds, [...certo].reverse()).acertou, true)
})
teste('colocou a losartana duas vezes de manhã', () => {
  assert.deepEqual(textos([{ medId: 'l', zona: 'cafe' }, { medId: 'l', zona: 'cafe' }, certo[2], certo[3]]),
    ['Colocou Losartana no café da manhã, mas é na janta.'])
})
teste('esqueceu uma dose', () => {
  assert.deepEqual(textos([certo[0], certo[2], certo[3]]), ['Esqueceu Losartana na janta.'])
})
teste('dose a mais num período que não tem', () => {
  assert.deepEqual(textos([...certo, { medId: 's', zona: 'almoco' }]),
    ['Colocou Sinvastatina no almoço, mas não é para tomar no almoço.'])
})
teste('dose repetida no período certo', () => {
  assert.deepEqual(textos([...certo, { medId: 's', zona: 'cama' }]),
    ['Colocou Sinvastatina 2 vezes na hora de dormir, mas é só 1 vez.'])
})
teste('não colocou o remédio em lugar nenhum', () => {
  assert.deepEqual(textos(certo.filter((c) => c.medId !== 's')), ['Não colocou Sinvastatina em nenhum horário.'])
})
teste('remédio de "se precisar" colocado com horário', () => {
  assert.deepEqual(textos([...certo.slice(0, 3), { medId: 'd', zona: 'cafe' }]),
    ['Dipirona é só quando precisar, não tem horário fixo.'])
})
teste('remédio de horário colocado em "se precisar"', () => {
  assert.deepEqual(textos([certo[0], { medId: 'l', zona: 'sos' }, certo[2], certo[3]]),
    ['Losartana tem horário certo: não é só quando precisar.', 'Esqueceu Losartana na janta.'])
})
teste('vários erros ao mesmo tempo', () => {
  assert.equal(compararDemonstracao(meds, []).problemas.length, 3)
})

teste('um remédio por vez: faltou e sobrou', () => {
  assert.deepEqual(conferirRemedio(losartana, ['cafe', 'almoco']), { certo: false, faltou: ['janta'], sobrou: ['almoco'] })
  assert.equal(conferirRemedio(losartana, ['janta', 'cafe']).certo, true)
  assert.equal(conferirRemedio(dipirona, ['sos']).certo, true)
})
teste('horário fora da faixa: mostra a hora real, sem arredondar', () => {
  const levo = { id: 'v', nome: 'Levotiroxina', horarios: ['07:00'], se_necessario: false }
  assert.equal(conferirRemedio(levo, ['acordar']).certo, true)
  assert.equal(quandoTomar(levo), 'às 7h, ao acordar')
  assert.equal(quandoTomar(losartana), 'no café da manhã, às 8h e na janta, às 20h')
})
teste('resumo depois de acertar', () => {
  assert.equal(resumoDoRemedio({ ...losartana, uso_continuo: true }), 'Duas vezes por dia, todos os dias, sem parar.')
  assert.equal(resumoDoRemedio({ id: 'a', nome: 'A', horarios: ['06:00', '14:00', '22:00'], duracao_dias: 7 }), 'Três vezes por dia, por 7 dias.')
})

teste('faixa mostra a hora real quando a receita foge da referência', () => {
  assert.deepEqual(horasForaDaFaixa({ horarios: ['06:00', '12:00', '18:00'] }), { janta: '18h' })
  assert.deepEqual(horasForaDaFaixa({ horarios: ['08:00', '20:00'] }), {})
  assert.deepEqual(horasForaDaFaixa({ horarios: ['07:00'] }), { acordar: '7h' })
})
teste('nome sem repetir a dosagem', () => {
  assert.equal(nomeComDose({ nome: 'Soro fisiológico 0,9%', dosagem: '0,9%' }), 'Soro fisiológico 0,9%')
  assert.equal(nomeComDose({ nome: 'Losartana', dosagem: '50 mg' }), 'Losartana 50 mg')
})

teste('frequência em palavras simples, sem abreviação', () => {
  assert.equal(frequenciaSimples({ horarios: ['06:00', '14:00', '22:00'] }), 'de 8 em 8 horas')
  assert.equal(frequenciaSimples({ horarios: ['08:00', '20:00'] }), 'de 12 em 12 horas')
  assert.equal(frequenciaSimples({ horarios: ['08:00', '14:00', '20:00'] }), '3 vezes por dia')
  assert.equal(frequenciaSimples({ horarios: ['08:00'] }), '1 vez por dia')
  const amox = { nome: 'Amoxicilina', horarios: ['06:00', '14:00', '22:00'], frequencia_texto: '8/8h' }
  assert.ok(!explicarRemedio(amox).includes('8/8h'))
})
teste('a voz não lê abreviação de receita', () => {
  assert.equal(paraFala('é de 8/8h'), 'é de 8 em 8 horas')
  assert.equal(paraFala('1cp VO 12/12 h'), '1 comprimido pela boca de 12 em 12 horas')
  assert.equal(paraFala('2 cp ao dia, 50mg'), '2 comprimidos ao dia, 50 miligramas')
  assert.equal(paraFala('1x ao dia'), '1 vez ao dia')
})
teste('descrição do remédio só usa a cor quando ela é a real', () => {
  assert.equal(descreverRemedio({ forma: 'capsula', cor: '#FFFFFF', cor_real: true }), 'a cápsula branca')
  assert.equal(descreverRemedio({ forma: 'comprimido', cor: '#FFD23F', cor_real: true, formato: 'comprido' }), 'o comprimido amarelo comprido')
  assert.equal(descreverRemedio({ forma: 'comprimido', cor: '#2F6FDB' }), 'o comprimido')
  assert.equal(descreverRemedio({ forma: 'outro', cor: '#2F6FDB', cor_real: true }), '')
})

teste('rotina da pessoa: acorda 8h, almoça 12h30, janta 19h, dorme 23h', () => {
  const rotina = { acordar: '08:00', cafe: '08:30', almoco: '12:30', janta: '19:00', cama: '23:00' }
  const amox = { id: 'a', nome: 'Amoxicilina', horarios: ['06:00', '14:00', '22:00'], se_necessario: false }
  const ibu = { id: 'i', nome: 'Ibuprofeno', horarios: ['08:00', '20:00'], se_necessario: false } // 12/12h
  const metf = { id: 'm', nome: 'Metformina', horarios: ['08:00', '12:00', '20:00'], se_necessario: false } // nas refeições
  const omep = { id: 'o', nome: 'Omeprazol', horarios: ['06:00'], se_necessario: false } // em jejum
  const dip = { id: 'd', nome: 'Dipirona', horarios: [], se_necessario: true }
  const ibuRefeicao = { ...ibu, id: 'ir', instrucoes: 'após refeição' }
  const [a2, i2, m2, o2, d2, ir2] = ajustarARotina([amox, ibu, metf, omep, dip, ibuRefeicao], ROTINA_PADRAO, rotina)
  assert.deepEqual(ir2.horarios, ['08:30', '19:00']) // 12/12h mas "após refeição": segue o café e a janta
  assert.deepEqual(a2.horarios, ['08:00', '16:00', '00:00']) // 8 em 8 horas a partir de quando acorda
  assert.deepEqual(i2.horarios, ['10:00', '22:00']) // 12 em 12 horas, mantém o intervalo
  assert.deepEqual(m2.horarios, ['08:30', '12:30', '19:00']) // acompanha as refeições
  assert.deepEqual(o2.horarios, ['08:00']) // ao acordar
  assert.equal(d2, dip)
  definirRotina(rotina)
  try {
    assert.equal(PERIODOS[0].hora, '8h')
    assert.deepEqual(a2.horarios.map((h) => periodoDe(h).id), ['acordar', 'tarde', 'cama'])
    assert.deepEqual(m2.horarios.map((h) => periodoDe(h).id), ['cafe', 'almoco', 'janta'])
    assert.deepEqual(horasForaDaFaixa(m2), {})
    assert.equal(conferirRemedio(a2, ['acordar', 'tarde', 'cama']).certo, true)
  } finally {
    definirRotina(ROTINA_PADRAO)
  }
  assert.equal(PERIODOS[0].hora, '6h')
  assert.equal(periodoDe('07:00').id, 'acordar')
  assert.equal(periodoDe('08:00').id, 'cafe')
  assert.equal(rotinaEmOrdem(rotina), true)
  assert.equal(rotinaEmOrdem({ ...rotina, janta: '11:00' }), false)
})

teste('a voz lê meio comprimido', () => {
  assert.equal(paraFala('1 e ½ comprimido'), '1 e meio comprimido')
  assert.equal(paraFala('½ comprimido'), 'meio comprimido')
})

teste('cartão sem leitura: quantos desenhos por dose', () => {
  const cp = (q, forma = 'comprimido') => unidadesDesenhaveis({ forma, quantidade_por_dose: q })
  assert.equal(cp('1 comprimido'), 1)
  assert.equal(cp('2 comprimidos'), 2)
  assert.equal(cp('meio comprimido'), 0.5)
  assert.equal(cp('1 e ½ comprimido'), 1.5)
  assert.equal(cp('1 cápsula', 'capsula'), 1)
  assert.equal(cp('20 gotas', 'gotas'), null) // gotas continuam com número escrito
  assert.equal(cp('6 comprimidos'), null) // muitos desenhos confundem
  assert.equal(cp(''), null)
})

teste('cartão sem leitura: tabela para marcar com X', () => {
  const amox = { horarios: ['22:00', '06:00', '14:00'], duracao_dias: 7 }
  const t = tabelaDeMarcar(amox)
  assert.equal(t.total, 21) // 3 por dia em 7 dias
  assert.deepEqual(t.linhas.map((l) => l.hora), ['06:00', '14:00', '22:00']) // na ordem do dia
  assert.deepEqual(tabelaDeMarcar({ horarios: ['06:00'], duracao_dias: 7, intervalo_dias: 2 }).dias, [1, 3, 5, 7]) // dia sim, dia não
  assert.equal(tabelaDeMarcar({ horarios: ['08:00'], uso_continuo: true }), null) // sem fim: sem tabela
  assert.equal(tabelaDeMarcar({ horarios: [], se_necessario: true, duracao_dias: 5 }), null)
  assert.equal(tabelaDeMarcar({ horarios: ['08:00'], duracao_dias: 0 }), null) // sem duração: não inventa
  assert.equal(tabelaDeMarcar({ horarios: ['08:00'], duracao_dias: 90 }), null) // longa demais para o papel
})

teste('cada remédio tem um símbolo diferente', () => {
  const meds = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}` }))
  const nomes = meds.map((m) => simboloDe(meds, m).nome)
  assert.equal(new Set(nomes).size, 8) // nunca repete na mesma receita
  assert.deepEqual(nomes.slice(0, 3), ['estrela', 'bolinha', 'triângulo'])
  assert.equal(simboloDoIndice(6).numero, 7) // depois do sexto, vira número
  assert.equal(simboloDe(meds, { id: 'fora' }), null)
})

console.log(`\n${n} testes passaram`)
