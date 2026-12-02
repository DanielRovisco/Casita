import { useEffect, useRef } from 'react'
import Aneis from './Aneis.jsx'
import { PESSOAS } from '../dados/pessoas.js'
import { usePresenca } from '../hooks/usePresenca.js'

/**
 * Primeira vez neste dispositivo: pergunta quem está aí, para saber como
 * cumprimentar. Guarda-se no aparelho; não é uma conta nem uma palavra-passe.
 */
export default function QuemEs({ quem, onEscolher }) {
  const aberto = quem === null
  const montado = usePresenca(aberto, 700)
  const titulo = useRef(null)

  // o foco vai para o título e não para um botão: assim nenhum dos dois
  // aparece "pré-escolhido", e o Tab leva logo ao Daniel
  useEffect(() => {
    if (aberto) titulo.current?.focus({ preventScroll: true })
  }, [aberto])

  if (!montado) return null

  return (
    <div
      className="quem-es"
      data-estado={aberto ? 'aberto' : 'fechado'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quem-es-titulo"
    >
      <div className="quem-es__miolo">
        <Aneis tamanho={150} respira className="quem-es__aneis" />

        <p className="quem-es__etiqueta">Ninho</p>
        <h1 className="quem-es__titulo" id="quem-es-titulo" ref={titulo} tabIndex={-1}>
          Quem está <em>aí</em>?
        </h1>
        <p className="quem-es__texto">Só para saber como te cumprimentar.</p>

        <div className="quem-es__escolhas">
          {Object.values(PESSOAS).map((p) => (
            <button
              key={p.id}
              className="escolha"
              type="button"
              onClick={() => onEscolher(p.id)}
            >
              <span className="escolha__inicial" aria-hidden="true">
                {p.inicial}
              </span>
              <span className="escolha__nome">{p.nome}</span>
            </button>
          ))}
        </div>

        <p className="quem-es__nota">Podes trocar a qualquer momento.</p>
      </div>
    </div>
  )
}
