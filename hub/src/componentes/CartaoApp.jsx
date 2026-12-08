import { useRef } from 'react'
import Icone from './Icone.jsx'

export default function CartaoApp({ app, indice, atrasoBase = 900 }) {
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
      style={{ '--atraso': `${atrasoBase + indice * 90}ms` }}
      href={`#/${app.id}`}
      onPointerMove={seguir}
    >
      <span className="cartao__icone" aria-hidden="true">
        <Icone nome={app.icone} tamanho={22} />
      </span>

      <div className="cartao__texto">
        <h3 className="cartao__titulo">
          {app.nome}
          {app.estado === 'em-breve' && (
            <span className="estado">
              <i aria-hidden="true" />
              Em breve
            </span>
          )}
        </h3>
        <p className="cartao__resumo">{app.resumo}</p>
      </div>

      <Icone nome="seta" tamanho={18} className="cartao__seta" />
    </a>
  )
}
