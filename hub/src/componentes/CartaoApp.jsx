import { useRef } from 'react'
import ArteApp from './ArteApp.jsx'
import Icone from './Icone.jsx'

export default function CartaoApp({ app, indice, atrasoBase = 980 }) {
  const ref = useRef(null)

  // luz quente que acompanha o rato dentro do cartão
  const seguir = (e) => {
    if (e.pointerType !== 'mouse' || !ref.current) return
    const caixa = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--mx', `${e.clientX - caixa.left}px`)
    ref.current.style.setProperty('--my', `${e.clientY - caixa.top}px`)
  }

  return (
    <a
      ref={ref}
      className="cartao revelar"
      style={{ '--atraso': `${atrasoBase + indice * 110}ms` }}
      href={`#/${app.id}`}
      onPointerMove={seguir}
    >
      <div className="cartao__arte">
        <ArteApp tipo={app.arte} />
        <span className="cartao__n tnum">{String(indice + 1).padStart(2, '0')}</span>
        {app.estado === 'em-breve' && (
          <span className="estado">
            <i aria-hidden="true" />
            Em breve
          </span>
        )}
      </div>

      <div className="cartao__corpo">
        <h3 className="cartao__titulo">
          <Icone nome={app.icone} tamanho={19} />
          {app.nome}
        </h3>
        <p className="cartao__resumo">{app.resumo}</p>
      </div>

      <Icone nome="seta" tamanho={18} className="cartao__seta" />
    </a>
  )
}
