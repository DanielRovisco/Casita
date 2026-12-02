import { useEffect, useMemo, useRef } from 'react'
import Aneis from './Aneis.jsx'
import Icone from './Icone.jsx'
import { APPS } from '../dados/apps.js'
import { OUTRA, PESSOAS } from '../dados/pessoas.js'

export default function Lateral({ aberta, movel, rota, quem, onTrocar, onPesquisar, onFechar }) {
  const ref = useRef(null)

  // fechada no telemóvel, fica fora do alcance do teclado e dos leitores de ecrã
  useEffect(() => {
    if (ref.current) ref.current.inert = movel && !aberta
  }, [movel, aberta])

  const atalho = useMemo(
    () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'),
    []
  )

  const atual = quem ? PESSOAS[quem] : null
  const outra = quem ? PESSOAS[OUTRA[quem]] : null

  return (
    <aside
      ref={ref}
      className={`lateral${aberta ? ' lateral--aberta' : ''}`}
      aria-label="Navegação principal"
    >
      <div className="lateral__topo">
        <a className="lateral__marca" href="#/" onClick={onFechar}>
          <Aneis tamanho={32} />
          <span className="lateral__nome">Ninho</span>
        </a>
        <button className="lateral__fechar" type="button" onClick={onFechar} aria-label="Fechar menu">
          <Icone nome="fechar" tamanho={20} />
        </button>
      </div>

      <button className="lateral__pesquisa" type="button" onClick={onPesquisar}>
        <Icone nome="pesquisa" tamanho={17} />
        <span>Pesquisar</span>
        <kbd>{atalho}</kbd>
      </button>

      <nav aria-label="Secções">
        <a
          className={`nav-item${rota === '/' ? ' nav-item--ativo' : ''}`}
          href="#/"
          aria-current={rota === '/' ? 'page' : undefined}
          onClick={onFechar}
        >
          <Icone nome="casa" />
          Início
        </a>

        <p className="lateral__rotulo">Apps</p>

        {APPS.map((app) => {
          const ativo = rota === `/${app.id}`
          return (
            <a
              key={app.id}
              className={`nav-item${ativo ? ' nav-item--ativo' : ''}`}
              href={`#/${app.id}`}
              aria-current={ativo ? 'page' : undefined}
              onClick={onFechar}
            >
              <Icone nome={app.icone} />
              {app.nome}
              {app.estado === 'em-breve' && <span className="nav-item__etiqueta">em breve</span>}
            </a>
          )
        })}
      </nav>

      {atual && (
        <div className="lateral__rodape">
          <button
            className="quem"
            type="button"
            onClick={onTrocar}
            aria-label={`A usar como ${atual.nome}. Trocar para ${outra.nome}`}
          >
            <span className="avatar" aria-hidden="true">
              {atual.inicial}
            </span>
            <span className="quem__texto">
              <b>{atual.nome}</b>
              <small>Trocar para {outra.nome}</small>
            </span>
            <Icone nome="trocar" tamanho={17} />
          </button>
        </div>
      )}
    </aside>
  )
}
