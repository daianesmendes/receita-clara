// Cores bem diferentes entre si, para combinar com a caixinha do remédio.
export const CORES = ['#2f6fed', '#e8590c', '#2b8a3e', '#c2255c', '#7048e8', '#0c8599', '#b08800', '#5c3d2e']
export const corDoIndice = (i) => CORES[i % CORES.length]

export const gerarId = () => Math.random().toString(36).slice(2, 10)
