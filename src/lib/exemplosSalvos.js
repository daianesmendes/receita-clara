// Leituras já feitas pela IA nas receitas de exemplo (as mesmas da avaliação).
// Se a API estiver fora do ar, a demonstração continua funcionando com elas.
import dados from '../avaliacao/casos.json'
import salvos from '../avaliacao/resultados.json'

export function leituraSalva(caminho) {
  const caso = dados.casos.find((c) => (c.arquivo || `avaliacao/${c.id}.svg`) === caminho)
  return (caso && salvos.casos?.[caso.id]?.resultado) || null
}
