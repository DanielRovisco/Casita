import { Fragment } from 'react'

/* [x, y, raio, atraso] — pequenas luzes que cintilam devagar */
const ESTRELAS = [
  [118, 52, 1.3, 0],
  [262, 94, 0.9, 1.4],
  [418, 38, 1.4, 0.6],
  [566, 72, 0.9, 2.2],
  [694, 30, 1.1, 1.1],
  [1168, 64, 1.3, 0.3],
  [1292, 120, 0.9, 1.8],
  [1372, 46, 1.2, 0.9],
  [1044, 26, 0.9, 2.6],
  [336, 176, 0.9, 0.2],
  [206, 138, 1.1, 1.6],
  [1334, 212, 0.9, 2.0],
]

/* [raio, opacidade] — o aro principal e os ecos que se desvanecem */
const ECOS = [
  [112, 0.85],
  [150, 0.36],
  [194, 0.17],
  [244, 0.08],
]

/**
 * A capa da página, como nas páginas do Notion, mas desenhada em vez de uma
 * fotografia: dois aros que respiram, ecos a desvanecer e luzes ao longe.
 */
export default function Capa({ migalhas = [], compacta = false }) {
  return (
    <header className={`capa${compacta ? ' capa--compacta' : ''}`}>
      <svg
        className="capa__arte"
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id="capa-brilho" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="currentColor" stopOpacity=".36" />
            <stop offset=".35" stopColor="currentColor" stopOpacity=".16" />
            <stop offset=".7" stopColor="currentColor" stopOpacity=".04" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="capa-fio" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset=".4" stopColor="currentColor" stopOpacity=".3" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx="944" cy="150" rx="390" ry="170" fill="url(#capa-brilho)" />
        <line x1="0" x2="780" y1="204" y2="204" stroke="url(#capa-fio)" />

        <g className="capa__aneis capa__aneis--a">
          {ECOS.map(([r, o]) => (
            <circle key={r} cx="884" cy="150" r={r} fill="none" stroke="currentColor" strokeOpacity={o} />
          ))}
        </g>
        <g className="capa__aneis capa__aneis--b">
          {ECOS.map(([r, o]) => (
            <circle key={r} cx="1004" cy="150" r={r} fill="none" stroke="currentColor" strokeOpacity={o} />
          ))}
        </g>

        {ESTRELAS.map(([x, y, r, atraso]) => (
          <circle
            key={`${x}-${y}`}
            className="capa__estrela"
            cx={x}
            cy={y}
            r={r}
            fill="currentColor"
            style={{ animationDelay: `${atraso}s`, animationDuration: `${4 + (x % 3)}s` }}
          />
        ))}
      </svg>

      {migalhas.length > 0 && (
        <nav className="migalhas" aria-label="Localização">
          {migalhas.map((m, i) => (
            <Fragment key={m.t}>
              {i > 0 && (
                <span className="migalhas__sep" aria-hidden="true">
                  /
                </span>
              )}
              {m.h ? (
                <a href={m.h}>{m.t}</a>
              ) : (
                <span aria-current="page">{m.t}</span>
              )}
            </Fragment>
          ))}
        </nav>
      )}
    </header>
  )
}
