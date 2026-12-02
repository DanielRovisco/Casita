import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Mostra uma app dentro de uma shadow root, com o seu próprio CSS.
 *
 * Cada app traz as suas classes (.cartao, .estado, .barra…) e várias coincidem
 * com as do resto do Ninho. A shadow root fecha os dois lados: o CSS do Ninho
 * não entra na app e o da app não sai. As variáveis (cores, fontes) é que
 * atravessam a fronteira, e é por elas que a app herda o tema.
 */
export default function EmSombra({ css, children }) {
  const anfitriao = useRef(null)
  const [raiz, setRaiz] = useState(null)

  useLayoutEffect(() => {
    const el = anfitriao.current
    // o StrictMode corre isto duas vezes: attachShadow só se pode chamar uma
    setRaiz(el.shadowRoot ?? el.attachShadow({ mode: 'open' }))
  }, [])

  return (
    <div ref={anfitriao}>
      {raiz &&
        createPortal(
          <>
            <style>{css}</style>
            {children}
          </>,
          raiz
        )}
    </div>
  )
}
