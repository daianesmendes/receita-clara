import { simboloDe } from '../lib/simbolos'

const TINTA = '#17236B'

const FORMAS = {
  estrela: <path d="M20 3l5 11 12 1.2-9 8.1 2.7 11.7L20 29l-10.7 6 2.7-11.7-9-8.1L15 14z" />,
  bola: <circle cx="20" cy="20" r="15" />,
  triangulo: <path d="M20 4l17 30H3z" />,
  quadrado: <rect x="6" y="6" width="28" height="28" />,
  coracao: <path d="M20 35S4 25 4 14a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 11-16 21-16 21z" />,
  losango: <path d="M20 2l16 18-16 18L4 20z" />,
}

// Símbolo preto e cheio: legível de longe e em impressão preto e branco.
export default function Simbolo({ medicamentos, med, tamanho = 32 }) {
  const s = simboloDe(medicamentos, med)
  if (!s) return null
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 40 40" role="img" aria-label={`Símbolo: ${s.nome}`}
      style={{ flex: 'none', display: 'block' }}>
      {s.id === 'numero' ? (
        <>
          <circle cx="20" cy="20" r="17" fill="none" stroke={TINTA} strokeWidth="3" />
          <text x="20" y="27.5" textAnchor="middle" fontSize="21" fontWeight="800" fill={TINTA} fontFamily="Archivo, sans-serif">{s.numero}</text>
        </>
      ) : (
        <g fill={TINTA}>{FORMAS[s.id]}</g>
      )}
    </svg>
  )
}
