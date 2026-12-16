const URL_API = './api/ler-receita.php'

export async function lerReceita(corpo) {
  let resposta
  try {
    resposta = await fetch(URL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    })
  } catch {
    throw new Error('Sem conexão. Confira a internet e tente de novo.')
  }
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok || !dados?.ok) {
    throw new Error(dados?.mensagem || 'Não consegui ler a receita agora. Tente de novo.')
  }
  return dados.resultado
}
