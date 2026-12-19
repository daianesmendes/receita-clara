const URL_API = './api/ler-receita.php'

export async function lerReceita(corpo) {
  let resposta
  const controle = new AbortController()
  const limite = setTimeout(() => controle.abort(), 90_000) // o servidor tenta a IA principal e, se falhar, a reserva
  try {
    resposta = await fetch(URL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
      signal: controle.signal,
    })
  } catch (e) {
    throw new Error(e.name === 'AbortError'
      ? 'A leitura demorou demais. Tente de novo em instantes.'
      : 'Sem conexão. Confira a internet e tente de novo.')
  } finally {
    clearTimeout(limite)
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok || !dados?.ok) {
    throw new Error(dados?.mensagem || 'Não consegui ler a receita agora. Tente de novo.')
  }
  return dados.resultado
}
