// Ícones de traço do redesenho (redesenho/icones). Usam a cor do texto (currentColor).
const TRACOS = {
  tesoura: (
    <>
      <circle cx="10" cy="11" r="5" />
      <circle cx="10" cy="29" r="5" />
      <path d="M14 14l22 14M14 26l22-14" />
    </>
  ),
  sempre: <path d="M20 20c-3-4-5.5-6-8.5-6a6 6 0 0 0 0 12c3 0 5.5-2 8.5-6s5.5-6 8.5-6a6 6 0 0 1 0 12c-3 0-5.5-2-8.5-6z" />,
  calendario: <path d="M7 10h26v24H7zM7 17h26M13 6v7M27 6v7" />,
  acordar: <path d="M3 30h34M10 30a10 10 0 0 1 20 0M20 9v5M6.5 16.5l3.5 3M33.5 16.5l-3.5 3" />,
  cafe: <path d="M7 16h21v10a7 7 0 0 1-7 7h-7a7 7 0 0 1-7-7zM28 19h2a4.5 4.5 0 0 1 0 9h-2M14 5v5M21 5v5" />,
  almoco: (
    <>
      <circle cx="20" cy="20" r="8.5" />
      <path d="M5 8v8M5 16v17M35 8c-3 2-3.5 7-3 12h3zM35 20v13M2 8v5a3 3 0 0 0 6 0V8" />
    </>
  ),
  tarde: (
    <>
      <circle cx="20" cy="20" r="7.5" />
      <path d="M20 4v4M20 32v4M4 20h4M32 20h4M8.7 8.7l2.8 2.8M28.5 28.5l2.8 2.8M8.7 31.3l2.8-2.8M28.5 11.5l2.8-2.8" />
    </>
  ),
  janta: <path d="M4 20h32a16 13 0 0 1-32 0zM14 33h12M14 6c-3 3 3 5 0 8M22 6c-3 3 3 5 0 8" />,
  cama: (
    <>
      <path d="M4 12v22M4 28h32v6M36 28v-3a5 5 0 0 0-5-5H15v8M4 23h11" />
      <path d="M33 4a5.5 5.5 0 1 0 3 8a5 5 0 0 1-3-8z" />
    </>
  ),
  // "Só quando precisar": mão levantada pedindo ajuda
  sos: <path d="M20 6v14M14 9v13M26 9v13M32 15v11a10 10 0 0 1-10 10h-3a9 9 0 0 1-8-5l-4-8a2.5 2.5 0 0 1 4.3-2.5L14 24" />,
  camera: (
    <>
      <path d="M4 12h8l3-5h10l3 5h8v21H4z" />
      <circle cx="20" cy="22" r="6.5" />
    </>
  ),
  voltar: <path d="M25 8L13 20l12 12" />,
  mudo: <path d="M5 15v10h7l9 7V8l-9 7zM27 15l9 10M36 15l-9 10" />,
  impressora: <path d="M11 15V5h18v10M11 29H6V15h28v14h-5M11 24h18v12H11z" />,
  check: <path d="M8 21l8 8L33 11" />,
  refazer: <path d="M31 13A12 12 0 1 0 33 24M31 5v8h-8" />,
  seta: <path d="M6 20h27M23 10l10 10-10 10" />,
  caixa: <path d="M5 13l15-7 15 7v15l-15 7-15-7zM5 13l15 7 15-7M20 20v15" />,
  x: <path d="M10 10l20 20M30 10L10 30" />,
  som: <path d="M5 15v10h7l9 7V8l-9 7zM27 14a8 8 0 0 1 0 12M31 9a15 15 0 0 1 0 22" />,
}

export default function Icone({ nome, tamanho = 40, rotulo }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none', display: 'block' }}
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}
    >
      {TRACOS[nome]}
    </svg>
  )
}
