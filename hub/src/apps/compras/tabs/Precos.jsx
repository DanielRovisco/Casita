import { ValorInput } from '../../../nucleo/componentes.jsx'
import { formatarEuro } from '../../../nucleo/formato.js'
import { idPreco, resumoDoProduto } from '../calculos.js'
import { hoje } from '../estado.js'

const DIAS_ANTIGO = 14

const diasDesde = (data) => {
  const t = Date.parse(data)
  return Number.isFinite(t) ? Math.floor((Date.now() - t) / 86400000) : null
}

const formatarData = (data) => {
  const [a, m, d] = String(data).split('-')
  return d && m && a ? `${d}/${m}/${a.slice(2)}` : ''
}

const ligacao = (loja, nome) =>
  loja.url ? loja.url.replace('{q}', encodeURIComponent(nome)) : ''

export default function Precos({ estado, alterar }) {
  const { produtos, lojas, precos } = estado
  const lista = produtos.filter((p) => !p.comprado)

  const definir = (produtoId, lojaId, valor) =>
    alterar((s) => {
      const id = idPreco(produtoId, lojaId)
      const existe = s.precos.some((p) => p.id === id)
      const novo = { id, produtoId, lojaId, valor, data: hoje() }
      return { ...s, precos: existe ? s.precos.map((p) => (p.id === id ? novo : p)) : [...s.precos, novo] }
    })

  if (lista.length === 0) {
    return (
      <section className="cartao">
        <p className="vazio">Acrescenta produtos à lista para lhes pôr preços.</p>
      </section>
    )
  }

  return (
    <>
      {lista.map((p) => {
        const r = resumoDoProduto(p.id, precos, lojas)
        return (
          <section className="cartao" key={p.id}>
            <div className="cartao__topo">
              <h2 className="cartao__titulo">{p.nome}</h2>
              {r.diferenca > 0 && <span className="etiqueta-verde">até {formatarEuro(r.diferenca)} de diferença</span>}
            </div>
            <ul className="lista">
              {lojas.map((l) => {
                const atual = precos.find((x) => x.id === idPreco(p.id, l.id))
                const valor = atual?.valor ?? 0
                const dias = atual && valor > 0 ? diasDesde(atual.data) : null
                const maisBarato = r.maisBarato?.lojaId === l.id && r.lista.length > 1
                const url = ligacao(l, p.nome)
                return (
                  <li key={l.id} className={`linha linha--preco${maisBarato ? ' linha--barato' : ''}`}>
                    <div className="preco__loja">
                      <span>{l.nome}</span>
                      {atual && valor > 0 && (
                        <span className={`preco__data${dias !== null && dias > DIAS_ANTIGO ? ' preco__data--antigo' : ''}`}>
                          {formatarData(atual.data)}
                        </span>
                      )}
                    </div>
                    {url ? (
                      <a className="btn-texto" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${p.nome} no ${l.nome}`}>
                        Ver
                      </a>
                    ) : (
                      <span />
                    )}
                    <ValorInput valor={valor} ariaLabel={`Preço de ${p.nome} no ${l.nome}`} onChange={(v) => definir(p.id, l.id, v)} />
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
