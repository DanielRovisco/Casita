import { useMemo, useRef, useState } from 'react'

const L = 320
const A = 150
const MARGEM = { e: 4, d: 4, c: 14, b: 8 }

const rotuloMes = (t) => new Date(t).toLocaleDateString('pt-PT', { month: 'short', year: '2-digit' }).replace('.', '')

/**
 * Evolução ao longo do tempo: linha, área suave por baixo, linha de objetivo
 * (se houver) e um ponto que acompanha o dedo ou o rato com o valor exato.
 * Os eixos ficam de fora de propósito: o valor lê-se tocando.
 */
export function Evolucao({ pontos, cor, meta, formatar, titulo, rotulo = rotuloMes }) {
  const [ativo, setAtivo] = useState(null)
  const caixa = useRef(null)
  const id = useMemo(() => `g${Math.random().toString(36).slice(2, 8)}`, [])

  const geometria = useMemo(() => {
    if (pontos.length < 2) return null
    const valores = pontos.map((p) => p.valor)
    const incluiMeta = meta > 0 && meta < Math.max(...valores) * 2.5
    let min = Math.min(...valores, incluiMeta ? meta : Infinity)
    let max = Math.max(...valores, incluiMeta ? meta : -Infinity)
    if (max - min < 1e-9) { min -= 1; max += 1 }
    const folga = (max - min) * 0.12
    min -= folga
    max += folga
    const x = (i) => MARGEM.e + (i / Math.max(pontos.length - 1, 1)) * (L - MARGEM.e - MARGEM.d)
    const y = (v) => MARGEM.c + (1 - (v - min) / (max - min)) * (A - MARGEM.c - MARGEM.b)
    const xs = pontos.map((_, i) => x(i))
    const ys = pontos.map((p) => y(p.valor))
    const linha = xs.map((px, i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${ys[i].toFixed(1)}`).join(' ')
    const area = `${linha} L${xs.at(-1).toFixed(1)} ${A - MARGEM.b} L${xs[0].toFixed(1)} ${A - MARGEM.b} Z`
    return { xs, ys, linha, area, yMeta: incluiMeta ? y(meta) : null }
  }, [pontos, meta])

  if (!geometria) return null

  const escolher = (e) => {
    const r = caixa.current.getBoundingClientRect()
    const rel = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1)
    setAtivo(Math.round(rel * (pontos.length - 1)))
  }

  const mostrado = ativo ?? pontos.length - 1
  const p = pontos[mostrado]

  return (
    <div className="grafico">
      <div className="grafico__valor">
        <span className="grafico__data">{rotulo(p.t)}</span>
        <b>{formatar(p.valor)}</b>
      </div>
      <div
        ref={caixa}
        className="grafico__caixa"
        onPointerMove={escolher}
        onPointerDown={escolher}
        onPointerLeave={() => setAtivo(null)}
        onPointerCancel={() => setAtivo(null)}
      >
        <svg viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" role="img" aria-label={titulo}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={cor} stopOpacity="0.32" />
              <stop offset="1" stopColor={cor} stopOpacity="0" />
            </linearGradient>
          </defs>
          {geometria.yMeta !== null && (
            <line x1={MARGEM.e} x2={L - MARGEM.d} y1={geometria.yMeta} y2={geometria.yMeta} className="grafico__meta" vectorEffect="non-scaling-stroke" />
          )}
          <path d={geometria.area} fill={`url(#${id})`} />
          <path d={geometria.linha} fill="none" stroke={cor} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {ativo !== null && (
            <line x1={geometria.xs[mostrado]} x2={geometria.xs[mostrado]} y1={MARGEM.c} y2={A - MARGEM.b} className="grafico__guia" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        <span
          className="grafico__ponto"
          style={{ left: `${(geometria.xs[mostrado] / L) * 100}%`, top: `${(geometria.ys[mostrado] / A) * 100}%`, background: cor }}
        />
        {geometria.yMeta !== null && (
          <span className="grafico__meta-rotulo" style={{ top: `${(geometria.yMeta / A) * 100}%` }}>
            objetivo {formatar(meta)}
          </span>
        )}
      </div>
      <div className="grafico__eixo">
        <span>{rotulo(pontos[0].t)}</span>
        <span>{rotulo(pontos.at(-1).t)}</span>
      </div>
    </div>
  )
}

/** Duas barras horizontais, cada uma com a parte já feita (cheia) dentro do previsto (contorno). */
export function BarraFeita({ rotulo, previsto, feito, cor, formatar, maximo }) {
  const topo = Math.max(maximo, previsto, 1)
  const larguraPrevisto = (previsto / topo) * 100
  const larguraFeito = previsto > 0 ? Math.min(feito / previsto, 1) * larguraPrevisto : 0
  return (
    <div className="barra-feita">
      <div className="barra-feita__topo">
        <span>{rotulo}</span>
        <b>{formatar(previsto)}</b>
      </div>
      <div className="barra-feita__pista" role="img" aria-label={`${rotulo}: ${formatar(feito)} de ${formatar(previsto)}`}>
        <div className="barra-feita__previsto" style={{ width: `${larguraPrevisto}%`, borderColor: cor }} />
        <div className="barra-feita__feito" style={{ width: `${larguraFeito}%`, background: cor }} />
      </div>
      <p className="barra-feita__nota">{formatar(feito)} já confirmado</p>
    </div>
  )
}

/** Uma só barra dividida em partes, com legenda: o todo e como se reparte. */
export function Repartido({ partes, formatar }) {
  const total = partes.reduce((s, p) => s + Math.max(p.valor, 0), 0)
  return (
    <div className="repartido">
      <div className="repartido__barra" role="img" aria-label={partes.map((p) => `${p.nome} ${formatar(p.valor)}`).join(', ')}>
        {partes.map((p) => (
          <span key={p.nome} style={{ width: total > 0 ? `${(Math.max(p.valor, 0) / total) * 100}%` : 0, background: p.cor }} />
        ))}
      </div>
      <ul className="repartido__legenda">
        {partes.map((p) => (
          <li key={p.nome}>
            <i style={{ background: p.cor }} />
            {p.nome}
            <b>{formatar(p.valor)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
