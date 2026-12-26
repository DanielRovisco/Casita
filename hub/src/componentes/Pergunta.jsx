import { useEffect, useRef, useState } from 'react'
import { carregarConfig } from '../nucleo/sync/config.js'
import { perguntar, SUGESTOES } from '../lib/pergunta.js'
import Icone from './Icone.jsx'

/** O botão e o painel do assistente, à mão em qualquer página. */
export default function Pergunta({ quem }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [conversa, setConversa] = useState([])
  const [aPensar, setAPensar] = useState(false)
  const fim = useRef(null)
  const campo = useRef(null)

  useEffect(() => {
    if (aberto) campo.current?.focus()
  }, [aberto])

  useEffect(() => {
    fim.current?.scrollIntoView({ block: 'end' })
  }, [conversa, aPensar])

  const ativo = useRef(true)
  useEffect(() => () => { ativo.current = false }, [])

  useEffect(() => {
    if (!aberto) return undefined
    const fechar = (e) => e.key === 'Escape' && setAberto(false)
    window.addEventListener('keydown', fechar)
    return () => window.removeEventListener('keydown', fechar)
  }, [aberto])

  if (!quem) return null

  const enviar = async (pergunta) => {
    const limpa = pergunta.trim()
    if (!limpa || aPensar) return
    const historico = conversa.map((m) => ({ role: m.papel, content: m.texto }))
    setConversa((c) => [...c, { papel: 'user', texto: limpa }])
    setTexto('')
    setAPensar(true)
    try {
      const r = await perguntar({ pergunta: limpa, historico, quem, codigo: carregarConfig().codigo })
      if (!ativo.current) return
      setConversa((c) => [...c, { papel: 'assistant', texto: r.texto, fontes: r.fontes, erro: !r.ok }])
    } catch {
      if (!ativo.current) return
      setConversa((c) => [...c, { papel: 'assistant', texto: 'Não consegui responder. Tenta outra vez.', erro: true }])
    } finally {
      if (ativo.current) setAPensar(false)
    }
  }

  return (
    <>
      <button className="pergunta-botao" type="button" aria-label="Perguntar ao Ninho" aria-expanded={aberto} onClick={() => setAberto((a) => !a)}>
        <Icone nome={aberto ? 'fechar' : 'balao'} tamanho={20} />
      </button>

      {aberto && (
        <section className="pergunta" role="dialog" aria-label="Pergunta ao Ninho">
          <div className="pergunta__conversa">
            {conversa.length === 0 && (
              <div className="pergunta__sugestoes">
                {SUGESTOES.map((s) => (
                  <button key={s} type="button" onClick={() => enviar(s)}>{s}</button>
                ))}
              </div>
            )}
            {conversa.map((m, i) => (
              <div key={i} className={`pergunta__msg pergunta__msg--${m.papel}${m.erro ? ' pergunta__msg--erro' : ''}`}>
                <p>{m.texto}</p>
                {m.fontes?.length > 0 && (
                  <details className="pergunta__fonte">
                    <summary>Fonte</summary>
                    <ul>{m.fontes.map((f, j) => <li key={j}>{f}</li>)}</ul>
                  </details>
                )}
              </div>
            ))}
            {aPensar && <p className="pergunta__a-pensar">A ver…</p>}
            <div ref={fim} />
          </div>
          <form
            className="pergunta__form"
            onSubmit={(e) => {
              e.preventDefault()
              enviar(texto)
            }}
          >
            <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Pergunta qualquer coisa" aria-label="A tua pergunta" maxLength={500} enterKeyHint="send" />
            <button type="submit" disabled={aPensar || !texto.trim()}>Enviar</button>
          </form>
        </section>
      )}
    </>
  )
}
