import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { carregarConfig } from '../../../nucleo/sync/config.js'
import { chamar } from '../../../nucleo/supabase.js'
import { formatarEuro } from '../../../nucleo/formato.js'
import { ValorEditavel } from '../../../nucleo/componentes.jsx'
import { formatarSimples } from '../formato.js'
import { normalizarLinha } from '../linha.js'
import { otimizarCesto } from '../cesto.js'
import { pessoaAtual, porNoOrcamento } from '../orcamento.js'

const CACHE = 'ninho:compras:inteligente'
const LOJAS = { auchan: 'Auchan', lidl: 'Lidl', pingodoce: 'Pingo Doce', continente: 'Continente' }

const CHAVE_CESTO = 'ninho:compras:cesto'
const CESTO_INICIAL = {
  minimoExtra: 3,
  lojas: { auchan: { minutos: 30, km: 18 }, lidl: { minutos: 15, km: 9 } },
}

const lerCesto = () => {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE_CESTO))
    const n = (v, d) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d)
    return {
      minimoExtra: n(c?.minimoExtra, CESTO_INICIAL.minimoExtra),
      lojas: Object.fromEntries(
        Object.entries(CESTO_INICIAL.lojas).map(([id, d]) => [id, { minutos: n(c?.lojas?.[id]?.minutos, d.minutos), km: n(c?.lojas?.[id]?.km, d.km) }])
      ),
    }
  } catch {
    return CESTO_INICIAL
  }
}

const lerCache = () => {
  try {
    return JSON.parse(localStorage.getItem(CACHE)) ?? []
  } catch {
    return []
  }
}

const dia = (data) => {
  const d = new Date(data)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })
}

function Opcao({ o, destaque }) {
  const unidade = o.unidade ? `${formatarEuro(o.preco_unidade)}/${o.unidade}` : null
  return (
    <a className={`opcao${destaque ? ' opcao--melhor' : ''}`} href={o.url} target="_blank" rel="noopener noreferrer">
      <span className="opcao__loja">{LOJAS[o.loja] ?? o.loja}</span>
      <span className="opcao__nome">{o.produto.toLowerCase()}</span>
      <span className="opcao__preco">
        {formatarEuro(o.preco)}
        {unidade && <small> {unidade}</small>}
      </span>
      {o.promocao != null && (
        <span className="opcao__nota opcao__nota--promo">
          promoção{o.promocao_ate ? ` até ${dia(o.promocao_ate)}` : ''}
        </span>
      )}
      {o.desatualizado && <span className="opcao__nota">preço de {dia(o.visto)}, por confirmar</span>}
    </a>
  )
}

export default function Inteligente({ definicoes }) {
  const codigo = carregarConfig().codigo.trim()
  const [itens, setItens] = useState(lerCache)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [aCarregar, setACarregar] = useState(false)
  const ativo = useRef(true)
  const aMudar = useRef(0)
  const [vista, setVista] = useState('itens')
  const [sugestoes, setSugestoes] = useState([])
  const [aviso, setAviso] = useState('')
  const [cesto, setCesto] = useState(lerCesto)

  const mudarCesto = (seguinte) => {
    setCesto(seguinte)
    try {
      localStorage.setItem(CHAVE_CESTO, JSON.stringify(seguinte))
    } catch {
      // sem armazenamento: vale só nesta sessão
    }
  }

  const plano = useMemo(
    () =>
      otimizarCesto(
        itens,
        Object.fromEntries(Object.entries(cesto.lojas).map(([id, l]) => [id, { nome: LOJAS[id], ...l }])),
        {
          consumo: definicoes.consumo,
          precoGasoleo: definicoes.precoGasoleo,
          valorHora: definicoes.valorHora,
          minimoExtra: cesto.minimoExtra,
        }
      ),
    [itens, cesto, definicoes]
  )

  const atualizar = useCallback(async () => {
    // enquanto há uma alteração a caminho, uma leitura antiga não pode desfazê-la
    if (codigo.length < 8 || aMudar.current > 0) return
    try {
      const lista = await chamar('lista_comparar', { p_codigo: codigo })
      if (!ativo.current) return
      setItens(lista)
      chamar('lista_sugestoes', { p_codigo: codigo })
        .then((s) => ativo.current && setSugestoes(Array.isArray(s) ? s : []))
        .catch(() => {})
      setErro('')
      try {
        localStorage.setItem(CACHE, JSON.stringify(lista))
      } catch {
        // sem armazenamento: segue sem cache
      }
    } catch {
      if (ativo.current) setErro('Sem ligação. A mostrar o que ficou guardado.')
    }
  }, [codigo])

  useEffect(() => {
    ativo.current = true
    atualizar()
    const intervalo = setInterval(atualizar, 20000)
    const aoVoltar = () => document.visibilityState === 'visible' && atualizar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      ativo.current = false
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [atualizar])

  if (codigo.length < 8) {
    return (
      <section className="cartao">
        <p className="vazio">Liga a sincronização (o botão Local, em cima) com o vosso código, de pelo menos 8 caracteres.</p>
      </section>
    )
  }

  const correr = async (funcao, argumentos) => {
    aMudar.current += 1
    setACarregar(true)
    try {
      await chamar(funcao, { p_codigo: codigo, ...argumentos })
      setErro('')
    } catch (e) {
      setErro(e.message === 'texto_invalido' ? 'Texto inválido.' : 'Não consegui guardar. Tenta outra vez.')
    } finally {
      aMudar.current -= 1
      setACarregar(false)
    }
    await atualizar()
  }

  const juntar = async (e) => {
    e.preventDefault()
    const bruto = texto.trim()
    if (!bruto) return
    const { nome, qtd } = normalizarLinha(bruto)
    setTexto('')
    // aparece logo; o servidor confirma e traz os preços
    setItens((l) => [...l, { id: `novo-${Date.now()}`, nome, qtd, estado: 'pendente', opcoes: [] }])
    await correr('lista_juntar', { p_texto: bruto, p_qtd: qtd, p_nome: nome })
  }

  // marca já no ecrã e confirma depois
  const marcar = (item, comprado) => {
    setItens((l) => l.map((x) => (x.id === item.id ? { ...x, estado: comprado ? 'comprado' : 'pendente' } : x)))
    if (String(item.id).startsWith('novo-')) return
    correr('lista_atualizar', { p_id: item.id, p_estado: comprado ? 'comprado' : 'pendente' })
  }

  const noOrcamento = () => {
    const quem = pessoaAtual()
    const feito = porNoOrcamento(plano.melhor.produtos, quem)
    setAviso(feito ? `Ficou no orçamento ${quem === 'camila' ? 'da Camila' : 'do Daniel'}, por confirmar.` : 'Sem valor para pôr no orçamento.')
  }

  const remover = (item) => {
    setItens((l) => l.filter((x) => x.id !== item.id))
    if (!String(item.id).startsWith('novo-')) correr('lista_remover', { p_id: item.id })
  }

  const abaixoDoAlvo = (item) => {
    return Boolean(item.alvo) && item.estado !== 'comprado' && (item.opcoes ?? []).some((o) => Number(o.preco) > 0 && Number(o.preco) <= Number(item.alvo))
  }

  const definirAlvo = (item, valor) =>
    correr('lista_atualizar', valor > 0 ? { p_id: item.id, p_alvo: valor } : { p_id: item.id, p_limpar_alvo: true })

  const alertas = itens.filter(abaixoDoAlvo)
  const pendentes = itens.filter((i) => i.estado !== 'comprado')
  const comprados = itens.filter((i) => i.estado === 'comprado')

  const linha = (item) => {
    const [melhor, ...outras] = item.opcoes
    return (
      <li key={item.id} className={`item${item.estado === 'comprado' ? ' item--feito' : ''}`}>
        <div className="item__topo">
          <input
            className="check"
            type="checkbox"
            checked={item.estado === 'comprado'}
            aria-label={`${item.nome} comprado`}
            onChange={(e) => marcar(item, e.target.checked)}
          />
          <span className="item__nome">
            {item.nome}
            {Number(item.qtd) > 1 && <small> × {Number(item.qtd)}</small>}
          </span>
          <button className="btn-remover" type="button" aria-label={`Remover ${item.nome}`} onClick={() => remover(item)}>
            ×
          </button>
        </div>
        {item.estado !== 'comprado' &&
          (melhor ? (
            <div className="item__opcoes">
              <Opcao o={melhor} destaque />
              {outras[0] && <Opcao o={outras[0]} />}
            </div>
          ) : (
            <p className="item__sem">A procurar preços…</p>
          ))}
        {item.estado !== 'comprado' && (
          <div className="item__alvo">
            <span>Avisar abaixo de</span>
            <ValorEditavel valor={Number(item.alvo) || 0} formatar={(v) => (v > 0 ? formatarEuro(v) : '—')} ariaLabel={`Preço-alvo de ${item.nome}`} onChange={(v) => definirAlvo(item, v)} />
            {abaixoDoAlvo(item) && <b className="item__alerta">abaixo do alvo</b>}
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      <form className="cartao" onSubmit={juntar}>
        <div className="adicionar">
          <input
            className="campo"
            placeholder="leite meio gordo 6x"
            aria-label="Novo produto"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            enterKeyHint="done"
          />
          <button className="btn-principal" type="submit" disabled={aCarregar}>Juntar</button>
        </div>
        {erro && <p className="erro">{erro}</p>}
      </form>

      {alertas.length > 0 && (
        <section className="cartao cartao--alerta">
          <p className="cartao__etiqueta">Abaixo do preço-alvo</p>
          <ul className="lista">
            {alertas.map((i) => {
              const o = i.opcoes.filter((x) => Number(x.preco) > 0).sort((a, b) => a.preco - b.preco)[0]
              return (
                <li key={i.id} className="linha-dados linha-dados--dupla">
                  <span className="linha-dados__label">{i.nome}<span className="linha-dados__nota"> {LOJAS[o.loja] ?? o.loja}</span></span>
                  <span className="linha-dados__valor">{formatarEuro(o.preco)}<small className="alvo-ref"> alvo {formatarEuro(i.alvo)}</small></span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {sugestoes.length > 0 && (
        <section className="cartao">
          <p className="cartao__etiqueta">Já deve estar a acabar</p>
          <div className="sugestoes">
            {sugestoes.map((s) => (
              <button key={s.nome} type="button" className="sugestao" onClick={() => correr('lista_juntar', { p_texto: s.nome, p_qtd: 1, p_nome: s.nome })}>
                + {s.nome}
                <small>a cada {formatarSimples(s.intervalo_dias)} dias</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {plano.melhor && plano.melhor.linhas.some((l) => !l.semPreco) && (
        <section className="cartao">
          <p className="cartao__etiqueta">Melhor plano</p>
          <div className="valor-grande valor-grande--medio">
            {plano.melhor.lojas.length === 1
              ? `Tudo no ${LOJAS[plano.melhor.lojas[0]]}`
              : `Divide por ${plano.melhor.lojas.map((id) => LOJAS[id]).join(' e ')}`}
          </div>
          <p className="nota">
            {plano.poupanca > 0.005
              ? `Poupas ${formatarEuro(plano.poupanca)} face a ir só ao mais perto, já contando as viagens.`
              : 'Ir a mais lojas não compensa.'}
          </p>
          <div className="linha-dados"><span className="linha-dados__label">Produtos</span><span className="linha-dados__valor">{formatarEuro(plano.melhor.produtos)}</span></div>
          <div className="linha-dados"><span className="linha-dados__label">Viagens</span><span className="linha-dados__valor">{formatarEuro(plano.melhor.viagens)}</span></div>
          <div className="linha-dados"><span className="linha-dados__label">Total</span><span className="linha-dados__valor">{formatarEuro(plano.melhor.total)}</span></div>
          {plano.semPreco.length > 0 && <p className="nota">{plano.semPreco.length} sem preço, fora da conta.</p>}
          {plano.aproximados > 0 && <p className="nota">{plano.aproximados} sem opção nestas lojas, contado ao preço mais alto conhecido.</p>}
          <button className="btn-secundario" type="button" onClick={noOrcamento}>
            Pôr {formatarEuro(plano.melhor.produtos)} no Orçamento
          </button>
          {aviso && <p className="nota">{aviso}</p>}
          <div className="vistas" role="tablist" aria-label="Vista da lista">
            <button type="button" role="tab" aria-selected={vista === 'itens'} className={`vistas__btn${vista === 'itens' ? ' vistas__btn--ativo' : ''}`} onClick={() => setVista('itens')}>Por item</button>
            <button type="button" role="tab" aria-selected={vista === 'loja'} className={`vistas__btn${vista === 'loja' ? ' vistas__btn--ativo' : ''}`} onClick={() => setVista('loja')}>Por loja</button>
          </div>
        </section>
      )}

      {vista === 'loja' && plano.melhor && plano.porLoja.map((l) => (
        <section className="cartao" key={l.id}>
          <div className="cartao__topo">
            <h2 className="cartao__titulo">{l.loja}</h2>
            <span className="cartao__total">{formatarEuro(l.total)}</span>
          </div>
          <ul className="lista">
            {l.linhas.map(({ item, opcao, custo }) => (
              <li key={item.id} className="linha-dados linha-dados--dupla">
                <span className="linha-dados__label">
                  {item.nome}{Number(item.qtd) > 1 ? ` × ${Number(item.qtd)}` : ''}
                  <span className="linha-dados__nota"> {opcao.produto.toLowerCase()}</span>
                </span>
                <span className="linha-dados__valor">{formatarEuro(custo)}</span>
              </li>
            ))}
          </ul>
          <p className="nota">Viagem de {formatarEuro(l.viagem)}.</p>
        </section>
      ))}

      {vista === 'loja' && plano.melhor && (
        <section className="cartao">
          <h2 className="cartao__titulo cartao__titulo--solo">Distâncias</h2>
          <ul className="lista">
            {Object.entries(cesto.lojas).map(([id, l]) => (
              <li key={id} className="linha linha--loja">
                <span>{LOJAS[id]}</span>
                <span className="mini"><ValorEditavel valor={l.minutos} formatar={formatarSimples} sufixo=" min" ariaLabel={`Minutos até ${LOJAS[id]}`} onChange={(v) => mudarCesto({ ...cesto, lojas: { ...cesto.lojas, [id]: { ...l, minutos: v } } })} /></span>
                <span className="mini"><ValorEditavel valor={l.km} formatar={formatarSimples} sufixo=" km" ariaLabel={`Quilómetros até ${LOJAS[id]}`} onChange={(v) => mudarCesto({ ...cesto, lojas: { ...cesto.lojas, [id]: { ...l, km: v } } })} /></span>
              </li>
            ))}
          </ul>
          <hr className="separador" />
          <div className="linha-dados"><span className="linha-dados__label">Mínimo por loja a mais</span><span className="linha-dados__valor"><ValorEditavel valor={cesto.minimoExtra} formatar={formatarEuro} ariaLabel="Custo mínimo por loja a mais" onChange={(v) => mudarCesto({ ...cesto, minimoExtra: v })} /></span></div>
        </section>
      )}

      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Por comprar</h2>
          <span className="cartao__total">{pendentes.length}</span>
        </div>
        {pendentes.length === 0 ? <p className="vazio">Nada na lista.</p> : <ul className="lista">{pendentes.map(linha)}</ul>}
      </section>

      {comprados.length > 0 && (
        <section className="cartao">
          <h2 className="cartao__titulo cartao__titulo--solo">Comprado</h2>
          <ul className="lista">{comprados.map(linha)}</ul>
        </section>
      )}
    </>
  )
}
