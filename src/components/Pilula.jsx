// Desenho de cada remédio no traço do redesenho: contorno na cor da tinta e cor chapada.
// Forma (pela apresentação do remédio) + cor (pela ordem na receita) não se repetem numa mesma receita.
const TINTA = '#17236B'

export default function Pilula({ forma = 'comprimido', formato, cor = '#2F6FDB', tamanho = 40, rotulo }) {
  const props = {
    width: tamanho,
    height: tamanho,
    viewBox: '0 0 40 40',
    fill: 'none',
    style: { flex: 'none', display: 'block' },
    ...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true }),
  }
  const traco = { stroke: TINTA, strokeWidth: 2, strokeLinejoin: 'round' }
  switch (forma) {
    case 'capsula':
      return (
        <svg {...props}>
          <rect x="3" y="13" width="34" height="14" rx="7" fill="#fff" {...traco} />
          <path d="M20 13h-10a7 7 0 0 0 0 14h10z" fill={cor} {...traco} />
        </svg>
      )
    case 'xarope':
    case 'gotas':
      return (
        <svg {...props}>
          <path d="M16 4h8v6l5 5v19a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V15l5-5z" fill="#fff" {...traco} />
          <path d="M12 22h16v11a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2z" fill={cor} />
          <path d="M16 4h8v6l5 5v19a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V15l5-5z" {...traco} />
        </svg>
      )
    case 'colirio':
      return (
        <svg {...props}>
          <path d="M20 4l5 8v4h-10v-4z" fill="#fff" {...traco} />
          <rect x="12" y="16" width="16" height="20" rx="3" fill={cor} {...traco} />
        </svg>
      )
    case 'inalador':
    case 'spray_nasal':
      return (
        <svg {...props}>
          <rect x="14" y="4" width="12" height="22" rx="3" fill={cor} {...traco} />
          <path d="M10 24h20v8a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#fff" {...traco} />
        </svg>
      )
    case 'injecao':
      return (
        <svg {...props}>
          <g transform="rotate(-45 20 20)">
            <rect x="15" y="8" width="10" height="20" rx="2" fill="#fff" {...traco} />
            <rect x="16" y="16" width="8" height="11" fill={cor} />
            <path d="M12 6h16M20 28v9" {...traco} strokeLinecap="round" />
          </g>
        </svg>
      )
    case 'pomada':
      return (
        <svg {...props}>
          <path d="M6 14h22l6 6-6 6H6a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z" fill={cor} {...traco} />
          <rect x="33" y="17" width="4" height="6" rx="1" fill="#fff" {...traco} />
        </svg>
      )
    case 'sache':
      return (
        <svg {...props}>
          <rect x="8" y="5" width="24" height="30" rx="3" fill={cor} {...traco} />
          <path d="M8 11h24" stroke="#fff" strokeWidth="2.6" strokeDasharray="3 2" />
        </svg>
      )
    case 'outro':
      // Forma neutra (caixinha) para o que não é comprimido nem frasco: não fingir que é pílula.
      return (
        <svg {...props}>
          <rect x="7" y="10" width="26" height="22" rx="3" fill={cor} {...traco} />
          <path d="M7 17h26" stroke="#fff" strokeWidth="2.6" />
        </svg>
      )
    default:
      if (formato === 'comprido') {
        return (
          <svg {...props}>
            <rect x="4" y="12" width="32" height="16" rx="8" fill={cor} {...traco} />
            <path d="M20 12v16" stroke={cor === '#FFFFFF' ? TINTA : '#fff'} strokeWidth="2" />
          </svg>
        )
      }
      return (
        <svg {...props}>
          <circle cx="20" cy="20" r="13" fill={cor} {...traco} />
          <path d="M10 20h20" stroke={cor === '#FFFFFF' ? TINTA : '#fff'} strokeWidth={cor === '#FFFFFF' ? 2 : 2.6} />
        </svg>
      )
  }
}
