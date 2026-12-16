// Gera as imagens (SVG) das receitas fictícias usadas na avaliação.
// Uso: node scripts/gerar-receitas.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const { casos } = JSON.parse(readFileSync(new URL('../src/avaliacao/casos.json', import.meta.url)))
const saida = new URL('../public/avaliacao/', import.meta.url)
mkdirSync(saida, { recursive: true })

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
// ~~texto~~ vira texto riscado (rasura feita à mão)
const comRasura = (t) => esc(t).replace(/~~(.+?)~~/g, '<tspan text-decoration="line-through" style="text-decoration: line-through">$1</tspan>')
const CURSIVA = "'Bradley Hand', 'Segoe Print', 'Comic Sans MS', 'Snell Roundhand', cursive"
const RODAPE = '<text x="410" y="1060" font-family="Arial, sans-serif" font-size="14" fill="#888" text-anchor="middle">EXEMPLO FICTÍCIO PARA DEMONSTRAÇÃO · RECEITA CLARA</text>'

function papelDigitado(c, linhasVisiveis = c.linhas) {
  const corpo = linhasVisiveis
    .map((l, i) => {
      const negrito = /^\d\)/.test(l.trim()) ? ' font-weight="bold"' : ''
      return `<text x="70" y="${340 + i * 40}" xml:space="preserve"${negrito}>${esc(l)}</text>`
    })
    .join('\n      ')
  return `
  <rect width="820" height="1100" fill="#fdfdfb"/>
  <rect x="30" y="30" width="760" height="1040" fill="none" stroke="#9bb" stroke-width="2"/>
  <g font-family="Arial, Helvetica, sans-serif" fill="#222">
    <text x="410" y="90" font-size="26" font-weight="bold" text-anchor="middle">${esc(c.cabecalho[0])}</text>
    <text x="410" y="122" font-size="17" text-anchor="middle">${esc(c.cabecalho[1])}</text>
    <line x1="60" y1="145" x2="760" y2="145" stroke="#9bb" stroke-width="2"/>
    <text x="410" y="195" font-size="30" font-weight="bold" text-anchor="middle" letter-spacing="6">RECEITUÁRIO</text>
    <text x="70" y="255" font-size="19">${esc(c.paciente)}</text>
    <g font-family="'Courier New', Courier, monospace" font-size="21">
      ${corpo}
    </g>
    <text x="70" y="900" font-size="18">Cidade Fictícia, 16 de dezembro de 2026.</text>
    <line x1="430" y1="980" x2="740" y2="980" stroke="#333"/>
    <text x="585" y="1005" font-size="17" text-anchor="middle">Assinatura (fictícia)</text>
  </g>
  ${RODAPE}`
}

function papelManuscrito(c, { cor = '#1b2f6b', tamanho = 31, opacidade = 1, giro = -1.5, desfoque = 0 } = {}) {
  const pauta = Array.from({ length: 11 }, (_, i) => `<line x1="0" y1="${300 + i * 60}" x2="820" y2="${300 + i * 60}"/>`).join('')
  const corpo = c.linhas
    .map((l, i) => `<text x="${l.startsWith(' ') ? 120 : 70}" y="${352 + i * 60}" font-size="${tamanho}">${comRasura(l.trim())}</text>`)
    .join('\n    ')
  const filtro = desfoque ? `<filter id="d"><feGaussianBlur stdDeviation="${desfoque}"/></filter>` : ''
  return `
  <defs>${filtro}</defs>
  <rect width="820" height="1100" fill="#fbf8ef"/>
  <g stroke="#c9d7e8" stroke-width="1.5">${pauta}</g>
  <g font-family="Georgia, serif" fill="#334">
    <text x="410" y="80" font-size="24" text-anchor="middle" font-weight="bold">${esc(c.cabecalho[0])}</text>
    <text x="410" y="110" font-size="16" text-anchor="middle">${esc(c.cabecalho[1])}</text>
    <line x1="60" y1="135" x2="760" y2="135" stroke="#334" stroke-width="1.5"/>
  </g>
  <g font-family="${CURSIVA}" fill="${cor}" opacity="${opacidade}" transform="rotate(${giro} 410 550)"${desfoque ? ' filter="url(#d)"' : ''}>
    <text x="70" y="220" font-size="28">${esc(c.paciente)}</text>
    ${corpo}
    <text x="480" y="960" font-size="40">Assinatura</text>
  </g>
  ${RODAPE}`
}

function svg(conteudo, largura = 820, altura = 1100) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">${conteudo}\n</svg>\n`
}

const estilos = {
  digitada: (c) => svg(papelDigitado(c)),
  manuscrita: (c) => svg(papelManuscrito(c)),
  lapis: (c) => svg(papelManuscrito(c, { cor: '#6f6f6f', tamanho: 26, opacidade: 0.42, giro: -4, desfoque: 0.9 })),
  // Foto de celular: papel girado sobre a mesa, desfocado e com sombra de luz.
  foto: (c) =>
    svg(`
  <defs>
    <filter id="f"><feGaussianBlur stdDeviation="1.1"/></filter>
    <linearGradient id="luz" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/>
    </linearGradient>
  </defs>
  <rect width="1000" height="1250" fill="#6b5240"/>
  <g transform="translate(110 70) rotate(6 410 550)" filter="url(#f)">${papelDigitado(c)}</g>
  <rect width="1000" height="1250" fill="url(#luz)"/>`, 1000, 1250),
  // Foto à noite, com pouca luz, de uma receita escrita à mão.
  'foto-escura': (c) =>
    svg(`
  <defs>
    <filter id="g"><feGaussianBlur stdDeviation="1.3"/></filter>
    <radialGradient id="sombra" cx=".35" cy=".3" r=".9">
      <stop offset="0" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".62"/>
    </radialGradient>
  </defs>
  <rect width="1000" height="1250" fill="#2b241d"/>
  <g transform="translate(95 80) rotate(-5 410 550)" filter="url(#g)">${papelManuscrito(c, { cor: '#24305e', tamanho: 30 })}</g>
  <rect width="1000" height="1250" fill="url(#sombra)"/>`, 1000, 1250),
  // Foto que cortou a receita no meio de um remédio.
  cortada: (c) => {
    const altura = 340 + c.corteDepoisDaLinha * 40 - 22
    return svg(papelDigitado(c), 820, 1100).replace('height="1100" viewBox="0 0 820 1100"', `height="${altura}" viewBox="0 0 820 ${altura}"`)
  },
  lista: (c) =>
    svg(`
  <rect width="820" height="1100" fill="#fffbe6"/>
  <g stroke="#c9d7e8" stroke-width="1.5">${Array.from({ length: 14 }, (_, i) => `<line x1="0" y1="${160 + i * 60}" x2="820" y2="${160 + i * 60}"/>`).join('')}</g>
  <line x1="90" y1="0" x2="90" y2="1100" stroke="#e8a0a0" stroke-width="2"/>
  <g font-family="${CURSIVA}" fill="#222" font-size="34">
    ${c.linhas.map((l, i) => `<text x="120" y="${150 + i * 60}">${esc(l)}</text>`).join('\n    ')}
  </g>
  ${RODAPE}`),
}

for (const c of casos) {
  if (c.tipo !== 'imagem' || c.arquivo) continue
  const gerar = estilos[c.estilo]
  if (!gerar) throw new Error(`Estilo desconhecido: ${c.estilo}`)
  writeFileSync(new URL(`${c.id}.svg`, saida), gerar(c))
  console.log(`✓ public/avaliacao/${c.id}.svg`)
}
