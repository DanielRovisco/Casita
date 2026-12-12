/** Ícones de traço fino, desenhados à medida para combinarem com a serifada. */
const TRACOS = {
  casa: (
    <>
      <path d="M4 10.8 12 4l8 6.8" />
      <path d="M6 9.6V19a1 1 0 0 0 1 1h3.2v-5h3.6v5H17a1 1 0 0 0 1-1V9.6" />
    </>
  ),
  pesquisa: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-3.9-3.9" />
    </>
  ),
  menu: (
    <>
      <path d="M4 8h16" />
      <path d="M4 16h10" />
    </>
  ),
  fechar: <path d="m6 6 12 12M18 6 6 18" />,
  trocar: (
    <>
      <path d="M4 8h13" />
      <path d="m14 4.5 3.5 3.5-3.5 3.5" />
      <path d="M20 16H7" />
      <path d="m10 12.5-3.5 3.5 3.5 3.5" />
    </>
  ),
  carteira: (
    <>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H18a1 1 0 0 1 1 1v1.5" />
      <rect x="3.5" y="8.5" width="17" height="11" rx="2.5" />
      <path d="M16 14h1.5" />
    </>
  ),
  carrinho: (
    <>
      <path d="M3.5 5h2.2l1.9 9.2a1 1 0 0 0 1 .8h8.1a1 1 0 0 0 1-.8L19 8.5H6.4" />
      <circle cx="9.5" cy="19" r="1.3" />
      <circle cx="16.5" cy="19" r="1.3" />
    </>
  ),
  balao: (
    <>
      <path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V15h-.5A2.5 2.5 0 0 1 4 12.5z" transform="translate(.5 .5)" />
      <path d="M9 9.5h6M9 12h3.5" />
    </>
  ),
  mais: <path d="M12 5v14M5 12h14" />,
  seta: <path d="M7.5 16.5 16.5 7.5M8.5 7.5h8v8" />,
  voltar: <path d="M19 12H5.5M11 6.5 5.5 12l5.5 5.5" />,
  calendario: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  relogio: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  pessoa: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 19.5c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
}

export default function Icone({ nome, tamanho = 18, className = '' }) {
  return (
    <svg
      className={`icone ${className}`.trim()}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {TRACOS[nome]}
    </svg>
  )
}
