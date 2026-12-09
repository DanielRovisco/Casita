import { useCallback, useEffect, useRef, useState } from 'react'
import { carregarConfig } from '../../../nucleo/sync/config.js'
import { chamar } from '../../../nucleo/supabase.js'
import { formatarEuro } from '../../../nucleo/formato.js'
import { normalizarLinha } from '../linha.js'

const CACHE = 'ninho:compras:inteligente'
const LOJAS = { auchan: 'Auchan', pingodoce: 'Pingo Doce', continente: 'Continente' }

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

export default function Inteligente() {
  const codigo = carregarConfig().codigo.trim()
  const [itens, setItens] = useState(lerCache)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [aCarregar, setACarregar] = useState(false)
  const ativo = useRef(true)
  const aMudar = useRef(0)

  const atualizar = useCallback(async () => {
    // enquanto há uma alteração a caminho, uma leitura antiga não pode desfazê-la
    if (codigo.length < 8 || aMudar.current > 0) return
    try {
      const lista = await chamar('lista_comparar', { p_codigo: codigo })
      if (!ativo.current) return
      setItens(lista)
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

  const remover = (item) => {
    setItens((l) => l.filter((x) => x.id !== item.id))
    if (!String(item.id).startsWith('novo-')) correr('lista_remover', { p_id: item.id })
  }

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
