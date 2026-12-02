import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Icone from './Icone.jsx'
import { APPS } from '../dados/apps.js'
import { OUTRA, PESSOAS } from '../dados/pessoas.js'
import { usePresenca } from '../hooks/usePresenca.js'
import { semAcentos } from '../lib/texto.js'

const irPara = (caminho) => {
  window.location.hash = caminho
}

/**
 * Pesquisa e atalhos (⌘K / Ctrl+K). Tudo o que existe no Ninho está aqui:
 * páginas, apps e ações. Funciona só com o teclado.
 */
export default function Paleta({ aberta, quem, onFechar, onTrocar }) {
  const montada = usePresenca(aberta, 240)
  const [consulta, setConsulta] = useState('')
  const [ativo, setAtivo] = useState(0)
  const campo = useRef(null)
  const origem = useRef(null)
  const idBase = useId().replace(/:/g, '')

  const outra = quem ? PESSOAS[OUTRA[quem]] : null

  const itens = useMemo(() => {
    const lista = [
      {
        id: 'inicio',
        grupo: 'Ir para',
        rotulo: 'Início',
        icone: 'casa',
        dica: '',
        termos: 'home principal',
        acao: () => irPara('/'),
      },
      ...APPS.map((app) => ({
        id: app.id,
        grupo: 'Ir para',
        rotulo: app.nome,
        icone: app.icone,
        dica: app.estado === 'em-breve' ? 'em breve' : '',
        termos: app.resumo,
        acao: () => irPara(`/${app.id}`),
      })),
    ]
    if (outra) {
      lista.push({
        id: 'trocar',
        grupo: 'Ações',
        rotulo: `Trocar para ${outra.nome}`,
        icone: 'trocar',
        dica: '',
        termos: 'mudar utilizador pessoa quem sou',
        acao: onTrocar,
      })
    }
    return lista
  }, [outra, onTrocar])

  const visiveis = useMemo(() => {
    const alvo = semAcentos(consulta.trim())
    if (!alvo) return itens
    return itens.filter((i) => semAcentos(`${i.rotulo} ${i.termos}`).includes(alvo))
  }, [itens, consulta])

  // ao abrir: guarda onde estava o foco, limpa e foca o campo; ao fechar, devolve
  useEffect(() => {
    if (aberta) {
      origem.current = document.activeElement
      setConsulta('')
      setAtivo(0)
      const f = requestAnimationFrame(() => campo.current?.focus())
      return () => cancelAnimationFrame(f)
    }
    origem.current?.focus?.()
    return undefined
  }, [aberta])

  useEffect(() => setAtivo(0), [consulta])

  useEffect(() => {
    const item = visiveis[ativo]
    if (item) document.getElementById(`${idBase}-${item.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [ativo, visiveis, idBase])

  if (!montada) return null

  const executar = (item) => {
    onFechar()
    item.acao()
  }

  const aoTeclar = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (visiveis.length) setAtivo((a) => (a + 1) % visiveis.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (visiveis.length) setAtivo((a) => (a - 1 + visiveis.length) % visiveis.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (visiveis[ativo]) executar(visiveis[ativo])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onFechar()
    } else if (e.key === 'Tab') {
      e.preventDefault() // o foco fica preso na pesquisa enquanto estiver aberta
    }
  }

  let grupoAnterior = null

  return (
    <div
      className="veu"
      data-estado={aberta ? 'aberto' : 'fechado'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar()
      }}
    >
      <div className="paleta" role="dialog" aria-modal="true" aria-label="Pesquisar e atalhos">
        <div className="paleta__campo">
          <Icone nome="pesquisa" tamanho={19} />
          <input
            ref={campo}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${idBase}-lista`}
            aria-activedescendant={visiveis[ativo] ? `${idBase}-${visiveis[ativo].id}` : undefined}
            aria-label="Pesquisar"
            placeholder="Para onde queres ir?"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck="false"
            enterKeyHint="go"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            onKeyDown={aoTeclar}
          />
          <kbd>esc</kbd>
        </div>

        <div className="paleta__lista" id={`${idBase}-lista`} role="listbox">
          {visiveis.length === 0 && (
            <p className="paleta__vazio">
              Nada encontrado para <em>{consulta.trim()}</em>.
            </p>
          )}

          {visiveis.map((item, i) => {
            const cabecalho = item.grupo !== grupoAnterior
            grupoAnterior = item.grupo
            return (
              <div key={item.id}>
                {cabecalho && <p className="paleta__grupo">{item.grupo}</p>}
                <div
                  id={`${idBase}-${item.id}`}
                  role="option"
                  aria-selected={i === ativo}
                  className="paleta__item"
                  onMouseMove={() => i !== ativo && setAtivo(i)}
                  onClick={() => executar(item)}
                >
                  <span className="paleta__icone">
                    <Icone nome={item.icone} tamanho={18} />
                  </span>
                  <span className="paleta__rotulo">{item.rotulo}</span>
                  {item.dica && <span className="paleta__dica">{item.dica}</span>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="paleta__rodape" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navegar
          </span>
          <span>
            <kbd>↵</kbd> abrir
          </span>
        </div>
      </div>
    </div>
  )
}
