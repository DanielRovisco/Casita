/** Uma pequena ilustração por app, para os cartões não serem todos iguais. */

const RAIOS = [22, 38, 56, 76, 98]

function Arcos() {
  return (
    <svg
      className="arte"
      viewBox="0 0 320 130"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="arcos-cima">
          <rect x="0" y="0" width="320" height="96" />
        </clipPath>
        <clipPath id="arcos-baixo">
          <rect x="0" y="96" width="320" height="40" />
        </clipPath>
        <radialGradient id="arcos-sol" cx="50%" cy="100%" r="62%">
          <stop offset="0" stopColor="currentColor" stopOpacity=".34" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="214" cy="96" rx="96" ry="70" fill="url(#arcos-sol)" />

      <g className="arte__aneis" clipPath="url(#arcos-cima)" fill="none" stroke="currentColor">
        {RAIOS.map((r, i) => (
          <circle key={r} cx="214" cy="96" r={r} strokeOpacity={0.9 - i * 0.17} />
        ))}
      </g>

      {/* o reflexo, mais apagado, por baixo do horizonte */}
      <g className="arte__aneis" clipPath="url(#arcos-baixo)" fill="none" stroke="currentColor">
        {RAIOS.map((r, i) => (
          <circle key={r} cx="214" cy="96" r={r} strokeOpacity={(0.9 - i * 0.17) * 0.28} />
        ))}
      </g>

      <line x1="0" x2="320" y1="96" y2="96" stroke="currentColor" strokeOpacity=".32" />
    </svg>
  )
}

function Linhas() {
  return (
    <svg className="arte" viewBox="0 0 320 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="linhas-sol" cx="50%" cy="100%" r="62%">
          <stop offset="0" stopColor="currentColor" stopOpacity=".3" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="214" cy="96" rx="96" ry="70" fill="url(#linhas-sol)" />
      <g className="arte__aneis" fill="none" stroke="currentColor">
        {[0, 1, 2, 3, 4].map((i) => (
          <line key={i} x1={130 + i * 14} x2={300} y1={30 + i * 14} y2={30 + i * 14} strokeOpacity={0.85 - i * 0.15} />
        ))}
      </g>
      <line x1="0" x2="320" y1="96" y2="96" stroke="currentColor" strokeOpacity=".32" />
    </svg>
  )
}

const ARTES = { arcos: Arcos, linhas: Linhas }

export default function ArteApp({ tipo }) {
  const Arte = ARTES[tipo] ?? Arcos
  return <Arte />
}
