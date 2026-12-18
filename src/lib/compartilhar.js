// O cartão vai inteiro dentro do link (depois do #), sem servidor e sem banco:
// nada fica guardado, e o link funciona para quem receber o QR code.
const CAMPOS = ['nome', 'dosagem', 'forma', 'quantidade_por_dose', 'horarios', 'se_necessario',
  'uso_continuo', 'duracao_dias', 'instrucoes', 'principio_ativo', 'cor', 'cor_real', 'formato', 'intervalo_dias', 'dia_semana', 'quantidade_receitada', 'unidade_receitada', 'perguntar_farmacia']

// meta: { conferidoPor, demonstracao } — quem conferiu e o resultado do Me Mostra
export function codificarCartao(medicamentos, meta = {}) {
  const compacto = { m: medicamentos.map((m) => CAMPOS.map((c) => m[c])), c: meta.conferidoPor || null, d: meta.demonstracao || null, r: meta.rotina || null }
  const bytes = new TextEncoder().encode(JSON.stringify(compacto))
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodificarCartao(codigo) {
  try {
    const b64 = codigo.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const compacto = JSON.parse(new TextDecoder().decode(bytes))
    const linhas = Array.isArray(compacto) ? compacto : compacto.m
    return {
      medicamentos: linhas.map((linha) => Object.fromEntries(CAMPOS.map((c, i) => [c, linha[i]]))),
      meta: { conferidoPor: compacto.c || null, demonstracao: compacto.d || null, rotina: compacto.r || null },
    }
  } catch {
    return null
  }
}

export function linkDoCartao(medicamentos, meta) {
  const base = window.location.href.split('#')[0]
  return `${base}#cartao=${codificarCartao(medicamentos, meta)}`
}

export const QUEM_CONFERIU = {
  familiar: 'familiar ou cuidador(a)',
  farmaceutico: 'farmacêutico(a)',
  agente: 'agente de saúde ou enfermagem',
  proprio: 'a própria pessoa',
}
