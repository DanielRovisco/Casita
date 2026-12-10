import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ABAS } from './estado.js'
import { mesDe } from './calculos.js'
import { useAgora } from './useAgora.js'
import { achatar, estampar, reconstruir } from './sync/registos.js'
import { carregarLocal, guardarLocal } from './sync/armazenamento.js'
import { useSync } from '../../nucleo/sync/useSync.js'
import { useEspelho } from '../../nucleo/sync/espelho.js'
import Dashboard from './tabs/Dashboard.jsx'
import Casa from './tabs/Casa.jsx'
import Carro from './tabs/Carro.jsx'
import Orcamento from './tabs/Orcamento.jsx'
import Sincronizacao, { estadoDaSync } from '../../nucleo/sync/Painel.jsx'

export default function OrcamentoApp() {
  const [{ aba, registos }, setLocal] = useState(carregarLocal)
  const [painelSync, setPainelSync] = useState(false)
  const raiz = useRef(null)
  const abasRef = useRef(null)
  const [bordas, setBordas] = useState({ esq: false, dir: false })
  const agora = useAgora()

  const estado = useMemo(() => reconstruir(registos), [registos])
  const estadoRef = useRef(estado)
  estadoRef.current = estado

  useEffect(() => {
    guardarLocal({ aba, registos })
  }, [aba, registos])

  const aplicarRemoto = useCallback((novos) => {
    setLocal((anterior) => ({ ...anterior, registos: novos }))
  }, [])

  const sync = useSync({ registos, aplicarRemoto })
  // cópia no Supabase, para o assistente poder calcular a partir dos dados
  useEspelho({ registos, aplicarRemoto, dominio: 'orcamento' })
  const etiqueta = estadoDaSync(sync.situacao)

  /** Carimba só os campos que mudaram — é isso que permite fundir por campo. */
  const definirVarios = (alteracoes) => {
    const seguinte = { ...estadoRef.current, ...alteracoes }
    setLocal((anterior) => ({
      ...anterior,
      registos: estampar(anterior.registos, achatar(seguinte), Date.now()),
    }))
  }

  const definir = (chave, valor) => definirVarios({ [chave]: valor })

  /**
   * Criar a categoria e atribuí-la à despesa tem de ser UMA alteração: em
   * duas, a segunda partia do estado anterior e marcava a categoria acabada
   * de criar como inexistente.
   */
  const criarCategoriaPara = (quemChave) => (categoria, despesaId) => {
    const atual = estadoRef.current
    definirVarios({
      categorias: [...atual.categorias, categoria],
      [quemChave]: {
        ...atual[quemChave],
        despesas: atual[quemChave].despesas.map((d) =>
          d.id === despesaId ? { ...d, categoria: categoria.id } : d
        ),
      },
    })
  }

  /** Desistir de a nomear: a categoria sai e a despesa volta ao que tinha. */
  const desfazerCategoriaPara = (quemChave) => (categoriaId, despesaId, anterior) => {
    const atual = estadoRef.current
    definirVarios({
      categorias: atual.categorias.filter((c) => c.id !== categoriaId),
      [quemChave]: {
        ...atual[quemChave],
        despesas: atual[quemChave].despesas.map((d) =>
          d.id === despesaId ? { ...d, categoria: anterior } : d
        ),
      },
    })
  }

  /** Apagar uma categoria não pode deixar despesas órfãs. */
  const removerCategoria = (id) => {
    const atual = estadoRef.current
    const restantes = atual.categorias.filter((c) => c.id !== id)
    if (restantes.length === 0) return

    const reserva = restantes[restantes.length - 1].id
    const remapear = (pessoa) => ({
      ...pessoa,
      despesas: pessoa.despesas.map((d) => (d.categoria === id ? { ...d, categoria: reserva } : d)),
    })

    definirVarios({
      categorias: restantes,
      daniel: remapear(atual.daniel),
      camila: remapear(atual.camila),
    })
  }

  // a fila de abas desvanece só do lado onde ainda há abas escondidas
  const medirBordas = useCallback(() => {
    const el = abasRef.current
    if (!el) return
    const esq = el.scrollLeft > 4
    const dir = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setBordas((b) => (b.esq === esq && b.dir === dir ? b : { esq, dir }))
  }, [])

  useEffect(() => {
    medirBordas()
    const observador = new ResizeObserver(medirBordas)
    observador.observe(abasRef.current)
    return () => observador.disconnect()
  }, [medirBordas])

  // a aba ativa tem de estar à vista, mesmo quando se chega a ela por um cartão
  useEffect(() => {
    abasRef.current
      ?.querySelector('.aba--ativa')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' })
  }, [aba, painelSync])

  const abrirAba = (novaAba) => {
    setPainelSync(false)
    setLocal((anterior) => ({ ...anterior, aba: novaAba }))
    // volta ao início da app, mas só se já se tinha passado por ele; o
    // scroll-margin-top do .app deixa o sítio certo por baixo da barra do Ninho
    if (raiz.current && raiz.current.getBoundingClientRect().top < 0) {
      raiz.current.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }

  /**
   * Virar o mês: as recorrentes ficam com os vistos limpos, as pontuais
   * saem. É determinístico, por isso dois dispositivos a virar o mesmo mês
   * chegam ao mesmo resultado e a fusão não tem nada que decidir.
   */
  useEffect(() => {
    const mes = mesDe(agora)
    const guardado = estadoRef.current.mes.atual

    if (!guardado) {
      definir('mes', { atual: mes })
      return
    }
    if (mes <= guardado) return

    const limpar = (pessoa) => ({
      ...pessoa,
      rendimentos: pessoa.rendimentos
        .filter((r) => r.recorrente)
        .map((r) => ({ ...r, confirmado: false })),
      despesas: pessoa.despesas
        .filter((d) => d.recorrente)
        .map((d) => ({ ...d, confirmado: false })),
    })

    definirVarios({
      mes: { atual: mes },
      daniel: limpar(estadoRef.current.daniel),
      camila: limpar(estadoRef.current.camila),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agora, estado.mes.atual])

  return (
    <div className="app" ref={raiz}>
      <header className="cabecalho">
        <div className="cabecalho__barra">
          <nav
            className="abas"
            aria-label="Secções do orçamento"
            ref={abasRef}
            onScroll={medirBordas}
            style={{
              '--fade-esq': bordas.esq ? '22px' : '0px',
              '--fade-dir': bordas.dir ? '22px' : '0px',
            }}
          >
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

        {!painelSync && aba === 'dashboard' && <Dashboard estado={estado} onAbrirAba={abrirAba} />}
        {!painelSync && aba === 'casa' && (
          <Casa dados={estado.casa} onChange={(casa) => definir('casa', casa)} />
        )}
        {!painelSync && aba === 'carro' && (
          <Carro dados={estado.carro} onChange={(carro) => definir('carro', carro)} />
        )}
        {!painelSync && aba === 'daniel' && (
          <Orcamento
            nome="Daniel"
            dados={estado.daniel}
            categorias={estado.categorias}
            mes={agora}
            onChange={(daniel) => definir('daniel', daniel)}
            onChangeCategorias={(categorias) => definir('categorias', categorias)}
            onCriarCategoria={criarCategoriaPara('daniel')}
            onDesfazerCategoria={desfazerCategoriaPara('daniel')}
            onRemoverCategoria={removerCategoria}
          />
        )}
        {!painelSync && aba === 'camila' && (
          <Orcamento
            nome="Camila"
            dados={estado.camila}
            categorias={estado.categorias}
            mes={agora}
            onChange={(camila) => definir('camila', camila)}
            onChangeCategorias={(categorias) => definir('categorias', categorias)}
            onCriarCategoria={criarCategoriaPara('camila')}
            onDesfazerCategoria={desfazerCategoriaPara('camila')}
            onRemoverCategoria={removerCategoria}
          />
        )}
      </main>

    </div>
  )
}
