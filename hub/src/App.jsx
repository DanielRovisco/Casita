import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import BarraTopo from './componentes/BarraTopo.jsx'
import Lateral from './componentes/Lateral.jsx'
import Paleta from './componentes/Paleta.jsx'
import Pergunta from './componentes/Pergunta.jsx'
import QuemEs from './componentes/QuemEs.jsx'
import { APPS } from './dados/apps.js'
import { OUTRA } from './dados/pessoas.js'
import { definirQuem, useQuem } from './hooks/useQuem.js'
import { useMedia } from './hooks/useMedia.js'
import { substituirRota, useRota } from './lib/rota.js'
import AppEmBreve from './paginas/AppEmBreve.jsx'
import Inicio from './paginas/Inicio.jsx'

/** A página de cada app ativa, descarregada só quando se abre. */
const PAGINAS = Object.fromEntries(
  APPS.filter((a) => a.carregar).map((a) => [a.id, lazy(a.carregar)])
)

export default function App() {
  const rota = useRota()
  const quem = useQuem()
  const movel = useMedia('(max-width: 899px)')
  const [menu, setMenu] = useState(false)
  const [paleta, setPaleta] = useState(false)

  const app = APPS.find((a) => `/${a.id}` === rota)
  const PaginaDaApp = app ? PAGINAS[app.id] : null
  const valida = rota === '/' || Boolean(app)

  // endereço que não existe: volta ao início
  useEffect(() => {
    if (!valida) substituirRota('/')
  }, [valida])

  // nova página: gaveta fechada, de volta ao topo, título do separador certo
  useEffect(() => {
    setMenu(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [rota])

  useEffect(() => {
    document.title = app ? `${app.nome} · Ninho` : 'Ninho'
  }, [app])

  // se deixou de ser telemóvel, a gaveta não pode ficar "aberta" por baixo
  useEffect(() => {
    if (!movel) setMenu(false)
  }, [movel])

  useEffect(() => {
    const aoTeclar = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaleta((aberta) => !aberta)
      } else if (e.key === 'Escape') {
        setMenu(false)
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [])

  // por baixo de uma gaveta ou janela, a página não deve andar
  const bloqueado = (menu && movel) || paleta || quem === null
  useEffect(() => {
    document.documentElement.style.overflow = bloqueado ? 'hidden' : ''
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [bloqueado])

  const trocar = useCallback(() => {
    if (quem) definirQuem(OUTRA[quem])
  }, [quem])

  const fecharMenu = useCallback(() => setMenu(false), [])
  const fecharPaleta = useCallback(() => setPaleta(false), [])
  const abrirPaleta = useCallback(() => {
    setMenu(false)
    setPaleta(true)
  }, [])

  return (
    <>
      <div className="ambiente" aria-hidden="true" />

      <div className="casca">
        <Lateral
          aberta={menu}
          movel={movel}
          rota={rota}
          quem={quem}
          onTrocar={trocar}
          onPesquisar={abrirPaleta}
          onFechar={fecharMenu}
        />

        <div
          className={`cortina${menu && movel ? ' cortina--visivel' : ''}`}
          onClick={fecharMenu}
          aria-hidden="true"
        />

        <div className="principal">
          <BarraTopo onMenu={() => setMenu(true)} onPesquisar={abrirPaleta} />

          <main key={rota} className="pagina">
            {rota === '/' && <Inicio quem={quem} />}
            {app && PaginaDaApp && (
              <Suspense fallback={null}>
                <PaginaDaApp app={app} />
              </Suspense>
            )}
            {app && !PaginaDaApp && <AppEmBreve app={app} />}
          </main>
        </div>
      </div>

      <Paleta aberta={paleta} quem={quem} onFechar={fecharPaleta} onTrocar={trocar} />
      <Pergunta quem={quem} />
      <QuemEs quem={quem} onEscolher={definirQuem} />
    </>
  )
}
