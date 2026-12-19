// Um símbolo para cada remédio da receita: o mesmo no cartão, na etiqueta da caixa e no Me Mostra.
// Resolve o caso dos remédios brancos e redondos, que a cor não diferencia, e funciona impresso em preto e branco.
// A escolha segue a ordem dos remédios na receita, então nunca se repete numa mesma receita.
export const SIMBOLOS = [
  { id: 'estrela', nome: 'estrela' },
  { id: 'bola', nome: 'bolinha' },
  { id: 'triangulo', nome: 'triângulo' },
  { id: 'quadrado', nome: 'quadrado' },
  { id: 'coracao', nome: 'coração' },
  { id: 'losango', nome: 'losango' },
]

// Depois do sexto remédio, o símbolo vira um número grande (7, 8...).
export function simboloDoIndice(i) {
  if (i < 0) return null
  if (i < SIMBOLOS.length) return SIMBOLOS[i]
  return { id: 'numero', numero: i + 1, nome: `número ${i + 1}` }
}

export function simboloDe(medicamentos, med) {
  return simboloDoIndice(medicamentos.findIndex((m) => m.id === med.id))
}
