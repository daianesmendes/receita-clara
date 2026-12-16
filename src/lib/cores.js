// Cores bem diferentes entre si, para combinar com a caixinha do remédio.
// As três primeiras vêm do redesenho; as outras seguem o mesmo traço chapado.
export const CORES = ['#2F6FDB', '#E8641B', '#3FB6A8', '#D6457A', '#8E5BD9', '#7A9A1E', '#B5651D', '#0F7F8C']
export const corDoIndice = (i) => CORES[i % CORES.length]

export const gerarId = () => Math.random().toString(36).slice(2, 10)
