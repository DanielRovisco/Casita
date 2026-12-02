import { useEffect, useRef, useState } from 'react'
import Aneis from './Aneis.jsx'
import { PESSOAS } from '../dados/pessoas.js'
import { usePresenca } from '../hooks/usePresenca.js'

const ORDEM = ['camila', 'daniel']
const atraso = (ms) => ({ '--atraso': `${ms}ms` })

/**
 * A intro: "Olá, eu sou…" e depois o nome. Aparece uma vez em cada aparelho;
 * a escolha fica guardada nele e não volta a perguntar. Não é uma conta.
 */
export default function QuemEs({ quem, onEscolher }) {
  const aberto = quem === null
  const montado = usePresenca(aberto, 700)
  const [escolhida, setEscolhida] = useState(null)
  const titulo = useRef(null)
  const temporizador = useRef(null)

  // o foco vai para o título e não para um botão: assim nenhum dos nomes
  // aparece "pré-escolhido", e o Tab leva logo ao primeiro
  useEffect(() => {
    if (aberto) titulo.current?.focus({ preventScroll: true })
  }, [aberto])

  useEffect(() => () => clearTimeout(temporizador.current), [])

  const escolher = (id) => {
    if (escolhida) return
    setEscolhida(id)
    // um instante para o nome escolhido se acender antes de a intro sair
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    temporizador.current = setTimeout(() => onEscolher(id), reduzido ? 0 : 520)
  }

  if (!montado) return null

  return (
    <div
      className={`quem-es${escolhida ? ' quem-es--escolhido' : ''}`}
      data-estado={aberto ? 'aberto' : 'fechado'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quem-es-titulo"
    >
      <div className="quem-es__miolo">
        <div className="revelar" style={atraso(100)}>
          <Aneis tamanho={150} respira className="quem-es__aneis" />
        </div>

        <p className="quem-es__etiqueta revelar" style={atraso(340)}>
          Ninho
        </p>

        <h1 className="quem-es__titulo" id="quem-es-titulo" ref={titulo} tabIndex={-1}>
          <span className="quem-es__linha revelar revelar--suave" style={atraso(540)}>
            Olá,
          </span>
          <span className="quem-es__linha revelar revelar--suave" style={atraso(720)}>
            <em>eu sou</em>
          </span>
        </h1>

        <div className="quem-es__escolhas">
          {ORDEM.map((id, i) => (
            <button
              key={id}
              type="button"
              className={`escolha revelar${escolhida === id ? ' escolha--ativa' : ''}${
                escolhida && escolhida !== id ? ' escolha--apagada' : ''
              }`}
              style={atraso(1050 + i * 140)}
              onClick={() => escolher(id)}
            >
              {PESSOAS[id].nome}
            </button>
          ))}
        </div>

        <p className="quem-es__nota revelar" style={atraso(1500)}>
          Só para saber como te cumprimentar. Fica guardado neste aparelho e não volto a perguntar.
        </p>
      </div>
    </div>
  )
}
