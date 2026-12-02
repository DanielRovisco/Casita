import { useId } from 'react'

/**
 * A marca do Ninho: dois aros que se cruzam, o espaço entre eles preenchido.
 * Herda a cor do texto (currentColor).
 */
export default function Aneis({ tamanho = 28, respira = false, className = '' }) {
  const id = `aneis-${useId().replace(/:/g, '')}`

  return (
    <svg
      className={`aneis${respira ? ' aneis--respira' : ''} ${className}`.trim()}
      width={tamanho}
      height={Math.round(tamanho * 0.625)}
      viewBox="0 0 64 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={id}>
          <circle cx="24" cy="20" r="15" />
        </clipPath>
      </defs>
      <circle cx="40" cy="20" r="15" fill="currentColor" fillOpacity=".17" clipPath={`url(#${id})`} />
      <circle cx="24" cy="20" r="15" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="40" cy="20" r="15" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}
