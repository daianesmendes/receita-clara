// Desenho simples para cada forma de remédio, pintado com a cor do remédio.
export default function Pilula({ forma = 'comprimido', cor = '#2f6fed', tamanho = 40 }) {
  const props = { width: tamanho, height: tamanho, viewBox: '0 0 40 40', 'aria-hidden': true }
  switch (forma) {
    case 'capsula':
      return (
        <svg {...props}>
          <g transform="rotate(-35 20 20)">
            <rect x="6" y="13" width="28" height="14" rx="7" fill="#fff" stroke={cor} strokeWidth="2.5" />
            <path d="M13 13h7v14h-7a7 7 0 0 1 0-14z" fill={cor} />
          </g>
        </svg>
      )
    case 'gotas':
    case 'colirio':
      return (
        <svg {...props}>
          <path d="M20 5c6 9 11 14 11 20a11 11 0 0 1-22 0c0-6 5-11 11-20z" fill={cor} />
          <path d="M15 25a5 5 0 0 0 5 5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      )
    case 'xarope':
      return (
        <svg {...props}>
          <rect x="14" y="4" width="12" height="6" rx="1.5" fill="#555" />
          <path d="M12 12h16l2 5v17a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V17z" fill={cor} />
          <rect x="13" y="20" width="14" height="9" rx="1.5" fill="#fff" opacity=".85" />
        </svg>
      )
    case 'inalador':
    case 'spray_nasal':
      return (
        <svg {...props}>
          <rect x="14" y="4" width="12" height="22" rx="3" fill={cor} />
          <path d="M10 24h20v8a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#fff" stroke={cor} strokeWidth="2.5" />
        </svg>
      )
    case 'injecao':
      return (
        <svg {...props}>
          <g transform="rotate(-45 20 20)">
            <rect x="15" y="8" width="10" height="20" rx="2" fill="#fff" stroke={cor} strokeWidth="2.5" />
            <rect x="15" y="16" width="10" height="12" fill={cor} />
            <rect x="12" y="5" width="16" height="3" rx="1.5" fill={cor} />
            <path d="M20 28v9" stroke="#555" strokeWidth="2" />
          </g>
        </svg>
      )
    case 'pomada':
      return (
        <svg {...props}>
          <path d="M8 14h20l6 6-6 6H8a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z" fill={cor} />
          <rect x="33" y="17" width="4" height="6" rx="1" fill="#555" />
        </svg>
      )
    case 'sache':
      return (
        <svg {...props}>
          <rect x="8" y="6" width="24" height="28" rx="3" fill={cor} />
          <path d="M8 11h24" stroke="#fff" strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      )
    default:
      return (
        <svg {...props}>
          <circle cx="20" cy="20" r="15" fill={cor} />
          <path d="M9 20h22" stroke="#fff" strokeWidth="2.5" opacity=".9" />
        </svg>
      )
  }
}
