import { useState } from 'react'
import { novoId, formatarEuro } from '../../../nucleo/formato.js'
import { idSeguro } from '../estado.js'
import { resumoDoProduto } from '../calculos.js'

export default function Lista({ estado, alterar }) {
  const [nome, setNome] = useState('')
  const { produtos, lojas, precos } = estado
  const porComprar = produtos.filter((p) => !p.comprado)
  const comprados = produtos.filter((p) => p.comprado)
  const nomeLoja = (id) => lojas.find((l) => l.id === id)?.nome

  const adicionar = (e) => {
    e.preventDefault()
    const limpo = nome.trim()
    if (!limpo) return
    alterar((s) => ({ ...s, produtos: [...s.produtos, { id: idSeguro(novoId()), nome: limpo, qtd: 1, comprado: false }] }))
    setNome('')
  }

  const mudar = (id, campos) =>
    alterar((s) => ({ ...s, produtos: s.produtos.map((p) => (p.id === id ? { ...p, ...campos } : p)) }))

  const remover = (id) => alterar((s) => ({ ...s, produtos: s.produtos.filter((p) => p.id !== id) }))

  const limparComprados = () => alterar((s) => ({ ...s, produtos: s.produtos.filter((p) => !p.comprado) }))

  const linha = (p) => {
    const r = resumoDoProduto(p.id, precos, lojas)
    return (
      <li key={p.id} className={`linha linha--produto${p.comprado ? ' linha--feito' : ''}`}>
        <input
          className="check"
          type="checkbox"
          checked={p.comprado}
          aria-label={`${p.nome} comprado`}
          onChange={(e) => mudar(p.id, { comprado: e.target.checked })}
        />
        <div className="produto__texto">
          <input
            className="campo campo--discreto"
            value={p.nome}
            aria-label="Nome do produto"
            onChange={(e) => mudar(p.id, { nome: e.target.value })}
          />
          {!p.comprado && p.nome.trim() && lojas.some((l) => l.url) && (
            <span className="produto__procurar">
              {lojas.filter((l) => l.url).map((l) => (
                <a key={l.id} href={l.url.replace('{q}', encodeURIComponent(p.nome.trim()))} target="_blank" rel="noopener noreferrer" aria-label={`Procurar ${p.nome} no ${l.nome}`}>
                  {l.nome} ↗
                </a>
              ))}
            </span>
          )}
          {r.maisBarato && !p.comprado && (
            <span className="produto__dica">
              {formatarEuro(r.maisBarato.valor)} em {nomeLoja(r.maisBarato.lojaId)}
            </span>
          )}
        </div>
        <input
          className="campo campo--qtd"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          aria-label={`Quantidade de ${p.nome}`}
          value={p.qtd}
          onChange={(e) => mudar(p.id, { qtd: Math.max(1, Math.floor(Number(e.target.value)) || 1) })}
        />
        <button className="btn-remover" type="button" aria-label={`Remover ${p.nome}`} onClick={() => remover(p.id)}>
          ×
        </button>
      </li>
    )
  }

  return (
    <>
      <form className="cartao" onSubmit={adicionar}>
        <div className="adicionar">
          <input
            className="campo"
            placeholder="Acrescentar à lista"
            aria-label="Novo produto"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <button className="btn-principal" type="submit">Juntar</button>
        </div>
      </form>

      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Por comprar</h2>
          <span className="cartao__total">{porComprar.length}</span>
        </div>
        {porComprar.length === 0 ? (
          <p className="vazio">Nada na lista.</p>
        ) : (
          <ul className="lista">
            {porComprar.map(linha)}
          </ul>
        )}
      </section>

      {comprados.length > 0 && (
        <section className="cartao">
          <div className="cartao__topo">
            <h2 className="cartao__titulo">Comprado</h2>
            <button className="btn-texto" type="button" onClick={limparComprados}>Limpar</button>
          </div>
          <ul className="lista">
            {comprados.map(linha)}
          </ul>
        </section>
      )}
    </>
  )
}
