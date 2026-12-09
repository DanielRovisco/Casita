import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSync } from '../../nucleo/sync/useSync.js'
import Sincronizacao, { estadoDaSync } from '../../nucleo/sync/Painel.jsx'
import { ABAS, DOMINIO, carregarLocal, guardarLocal, modelo } from './estado.js'
import { compararPlanos } from './calculos.js'
import Lista from './tabs/Lista.jsx'
import Inteligente from './tabs/Inteligente.jsx'
import Precos from './tabs/Precos.jsx'
import Onde from './tabs/Onde.jsx'
import Gasoleo from './tabs/Gasoleo.jsx'

export default function ComprasApp() {
  const [{ aba, registos }, setLocal] = useState(carregarLocal)
  const [painelSync, setPainelSync] = useState(false)
  const raiz = useRef(null)

  const estado = useMemo(() => modelo.reconstruir(registos), [registos])
  const estadoRef = useRef(estado)
  estadoRef.current = estado

  useEffect(() => {
    guardarLocal({ aba, registos })
  }, [aba, registos])

  const aplicarRemoto = useCallback((novos) => {
    setLocal((anterior) => ({ ...anterior, registos: novos }))
  }, [])

  const sync = useSync({ registos, aplicarRemoto, dominio: DOMINIO })
  const etiqueta = estadoDaSync(sync.situacao)

  /** Recebe o estado seguinte (função do estado atual) e carimba só o que mudou. */
  const alterar = useCallback((fazer) => {
    const seguinte = fazer(estadoRef.current)
    estadoRef.current = seguinte
    setLocal((anterior) => ({
      ...anterior,
      registos: modelo.aplicar(anterior.registos, seguinte, Date.now()),
    }))
  }, [])

  const params = useMemo(
    () => ({
      consumo: estado.definicoes.consumo,
      precoGasoleo: estado.definicoes.precoGasoleo,
      valorHora: estado.definicoes.valorHora,
    }),
    [estado.definicoes]
  )

  const analise = useMemo(
    () => compararPlanos(estado.produtos, estado.lojas, estado.precos, params),
    [estado.produtos, estado.lojas, estado.precos, params]
  )

  const abrirAba = (nova) => {
    setPainelSync(false)
    setLocal((anterior) => ({ ...anterior, aba: nova }))
    if (raiz.current && raiz.current.getBoundingClientRect().top < 0) {
      raiz.current.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  const comum = { estado, alterar, analise, params }

  return (
    <div className="app" ref={raiz}>
      <header className="cabecalho">
        <div className="cabecalho__barra">
          <nav className="abas" aria-label="Secções das compras">
            {ABAS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`aba ${!painelSync && aba === tab.id ? 'aba--ativa' : ''}`}
                aria-current={!painelSync && aba === tab.id ? 'page' : undefined}
                onClick={() => abrirAba(tab.id)}
              >
                {tab.nome}
              </button>
            ))}
          </nav>

          <button
            className="chip-sync"
            type="button"
            aria-label={`Sincronização: ${etiqueta.texto}`}
            onClick={() => setPainelSync((v) => !v)}
          >
            <span className="ponto" style={{ background: etiqueta.cor }} />
            {sync.ligado ? 'Nuvem' : 'Local'}
          </button>
        </div>
      </header>

      <main className="conteudo">
        {painelSync && <Sincronizacao sync={sync} onFechar={() => setPainelSync(false)} />}
        {!painelSync && aba === 'inteligente' && <Inteligente definicoes={estado.definicoes} />}
        {!painelSync && aba === 'lista' && <Lista {...comum} />}
        {!painelSync && aba === 'precos' && <Precos {...comum} />}
        {!painelSync && aba === 'onde' && <Onde {...comum} />}
        {!painelSync && aba === 'gasoleo' && <Gasoleo {...comum} />}
      </main>
    </div>
  )
}
