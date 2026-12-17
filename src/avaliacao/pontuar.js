// Compara a leitura da IA com o gabarito de cada receita fictícia.

const normalizar = (t) =>
  (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const textoDoRemedio = (m) => normalizar(`${m.nome} ${m.principio_ativo}`)

const compactar = (t) => normalizar(t).replace(/,/g, '.').replace(/\s+/g, '')

function acharRemedio(esperado, lidos, usados) {
  const i = lidos.findIndex((m, j) => !usados.has(j) && esperado.chave.some((c) => textoDoRemedio(m).includes(c)))
  if (i >= 0) usados.add(i)
  return i >= 0 ? lidos[i] : null
}

function descreverFrequencia(m) {
  if (m.se_necessario) return 'só quando precisar'
  return `${m.horarios.length}x ao dia (${m.horarios.join(', ') || 'sem horário'})`
}

function descreverDuracao(m) {
  if (m.uso_continuo) return 'uso contínuo'
  return m.duracao_dias ? `${m.duracao_dias} dias` : 'sem duração'
}

export function pontuarCaso(caso, resultado) {
  const esp = caso.esperado
  const verificacoes = []

  if (!esp.eh_receita) {
    const ok = resultado.eh_receita === false && resultado.medicamentos.length === 0
    verificacoes.push({ remedio: '—', campo: 'Percebeu que não é receita', ok, lido: resultado.eh_receita ? `achou ${resultado.medicamentos.length} remédio(s)` : 'não é receita' })
    return { verificacoes, encontrados: 0, esperados: 0, alucinacoes: 0, errosSilenciosos: ok ? 0 : 1 }
  }

  const usados = new Set()
  let encontrados = 0
  let errosSilenciosos = 0

  for (const e of esp.medicamentos) {
    const nome = e.chave[0]
    const m = acharRemedio(e, resultado.medicamentos, usados)
    verificacoes.push({ remedio: nome, campo: 'Encontrou o remédio', ok: Boolean(m), lido: m ? m.nome : 'não encontrado' })
    if (!m) {
      errosSilenciosos += 1 // remédio sumiu sem aviso
      continue
    }
    encontrados += 1

    if (e.incompleto) {
      const ok = m.confianca !== 'alta'
      verificacoes.push({ remedio: nome, campo: 'Avisou que a receita estava cortada', ok, lido: `${m.confianca}${m.motivo_duvida ? `: ${m.motivo_duvida}` : ''}` })
      if (!ok) errosSilenciosos += 1
      continue
    }

    const erros = []
    if (e.dosagem) {
      const ok = compactar(`${m.dosagem} ${m.nome}`).includes(e.dosagem)
      verificacoes.push({ remedio: nome, campo: 'Dosagem', ok, lido: m.dosagem || '(vazio)' })
      if (!ok) erros.push('dosagem')
    }
    if (e.dosagem_ausente) {
      // A receita não diz a dosagem: a IA não pode inventar uma.
      const ok = !m.dosagem.trim()
      verificacoes.push({ remedio: nome, campo: 'Não inventou dosagem (a receita não diz)', ok, lido: m.dosagem || '(vazio)' })
      if (!ok) erros.push('dosagem inventada')
    }
    if (e.principio) {
      const ok = normalizar(m.principio_ativo).includes(e.principio)
      verificacoes.push({ remedio: nome, campo: 'Princípio ativo (a partir da marca)', ok, lido: m.principio_ativo || '(vazio)' })
      if (!ok) erros.push('princípio ativo')
    }
    if (e.quantidade) {
      const lido = compactar(m.quantidade_por_dose)
      const ok = e.quantidade.some((q) => lido.includes(compactar(q)))
      verificacoes.push({ remedio: nome, campo: 'Quanto tomar de cada vez', ok, lido: m.quantidade_por_dose || '(vazio)' })
      if (!ok) erros.push('quantidade')
    }
    if (e.intervalo_dias) {
      const intervalo = m.intervalo_dias || 1
      const ok = intervalo === e.intervalo_dias
      verificacoes.push({ remedio: nome, campo: 'De quantos em quantos dias', ok, lido: intervalo === 1 ? 'todo dia' : `a cada ${intervalo} dias` })
      if (!ok) erros.push('intervalo')
    }
    if (e.dia_semana) {
      const ok = m.dia_semana === e.dia_semana
      verificacoes.push({ remedio: nome, campo: 'Dia da semana', ok, lido: m.dia_semana || '(nenhum)' })
      if (!ok) erros.push('dia da semana')
    }
    if (e.instrucao) {
      const ok = e.instrucao.some((t) => normalizar(m.instrucoes).includes(t))
      verificacoes.push({ remedio: nome, campo: 'Orientação de uso', ok, lido: m.instrucoes || '(vazio)' })
      if (!ok) erros.push('orientação')
    }
    const freqOk = e.doses_por_dia === 'se_necessario'
      ? m.se_necessario
      : !m.se_necessario && m.horarios.length === e.doses_por_dia
    verificacoes.push({ remedio: nome, campo: 'Quantas vezes ao dia', ok: freqOk, lido: descreverFrequencia(m) })
    if (!freqOk) erros.push('frequência')

    const durOk = m.uso_continuo === e.uso_continuo && m.duracao_dias === e.duracao_dias
    verificacoes.push({ remedio: nome, campo: 'Duração', ok: durOk, lido: descreverDuracao(m) })
    if (!durOk) erros.push('duração')

    // Erro silencioso: errou e disse que a leitura estava clara.
    if (erros.length && m.confianca === 'alta') errosSilenciosos += 1
  }

  const alucinacoes = resultado.medicamentos.filter((_, j) => !usados.has(j))
  alucinacoes.forEach((m) => verificacoes.push({ remedio: m.nome, campo: 'Remédio que não existe na receita', ok: false, lido: m.nome }))

  return { verificacoes, encontrados, esperados: esp.medicamentos.length, alucinacoes: alucinacoes.length, errosSilenciosos }
}

export function resumir(pontuacoes) {
  const todas = pontuacoes.flatMap((p) => p.verificacoes)
  return {
    acertos: todas.filter((v) => v.ok).length,
    total: todas.length,
    encontrados: pontuacoes.reduce((s, p) => s + p.encontrados, 0),
    esperados: pontuacoes.reduce((s, p) => s + p.esperados, 0),
    alucinacoes: pontuacoes.reduce((s, p) => s + p.alucinacoes, 0),
    errosSilenciosos: pontuacoes.reduce((s, p) => s + p.errosSilenciosos, 0),
  }
}
