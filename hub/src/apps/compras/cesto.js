import { compararPlanos, custoViagem } from './calculos.js'

const arredondar = (n) => Math.round(n * 100) / 100

/**
 * O que custa uma opção para a quantidade pedida. Para comparar lojas em pé de
 * igualdade, o custo é feito para o mesmo tamanho de referência (o da opção
 * mais barata por unidade): "o mesmo leite, ao preço da loja X". Sem preço por
 * unidade, conta o preço da embalagem e fica marcado como aproximado.
 */
export function custosDoItem(item) {
  const opcoes = (item.opcoes ?? []).filter((o) => Number(o.preco) > 0)
  if (opcoes.length === 0) return []

  const comUnidade = opcoes.filter((o) => Number(o.preco_unidade) > 0 && Number(o.tamanho) > 0)
  const referencia = [...comUnidade].sort((a, b) => a.preco_unidade - b.preco_unidade)[0]

  return opcoes.map((o) => {
    const comparavel = referencia && o.unidade === referencia.unidade && Number(o.preco_unidade) > 0
    return {
      ...o,
      custoUnitario: arredondar(comparavel ? o.preco_unidade * referencia.tamanho : o.preco),
      aproximado: !comparavel,
    }
  })
}

/**
 * Compara "tudo numa loja" com dividir por várias, contando a viagem de cada
 * uma e um custo mínimo por cada loja a mais, para nunca sugerir deslocações
 * por poupanças ridículas.
 *
 * lojas: { id: { nome, minutos, km } }   params: { consumo, precoGasoleo, valorHora, minimoExtra }
 */
export function otimizarCesto(itens, lojas, params) {
  const pendentes = itens.filter((i) => i.estado !== 'comprado')
  const custos = new Map(pendentes.map((i) => [i.id, custosDoItem(i)]))

  const lojasUsadas = Object.keys(lojas).filter((id) =>
    [...custos.values()].some((lista) => lista.some((o) => o.loja === id))
  )
  const listaLojas = lojasUsadas.map((id) => ({ id, nome: lojas[id].nome, minutos: lojas[id].minutos, km: lojas[id].km }))

  const produtos = pendentes.map((i) => ({ id: i.id, nome: i.nome, qtd: Number(i.qtd) || 1, comprado: false }))
  const precos = []
  for (const item of pendentes) {
    for (const o of custos.get(item.id)) {
      if (lojasUsadas.includes(o.loja)) {
        precos.push({ id: `${item.id}~${o.loja}`, produtoId: item.id, lojaId: o.loja, valor: o.custoUnitario })
      }
    }
  }

  const analise = compararPlanos(produtos, listaLojas, precos, params)
  const minimo = Number(params.minimoExtra) || 0

  // cada loja a mais paga, no mínimo, o custo mínimo da deslocação
  const planos = analise.planos
    .map((p) => {
      const extra = Math.max(0, p.lojas.length - 1) * minimo
      return { ...p, viagens: arredondar(p.viagens + extra), total: arredondar(p.total + extra) }
    })
    .sort((a, b) => a.total - b.total || a.lojas.length - b.lojas.length)

  const melhor = planos[0] ?? null
  const base = analise.maisPerto ? planos.find((p) => p.lojas.length === 1 && p.lojas[0] === analise.maisPerto.id) : null

  // a vista por loja do melhor plano
  const porLoja = melhor
    ? melhor.lojas.map((id) => {
        const linhas = melhor.linhas
          .filter((l) => l.lojaId === id)
          .map((l) => {
            const item = pendentes.find((i) => i.id === l.produtoId)
            const opcao = custos.get(l.produtoId).find((o) => o.loja === id)
            return { item, opcao, custo: l.total }
          })
        return { loja: lojas[id].nome, id, linhas, total: arredondar(linhas.reduce((s, l) => s + l.custo, 0)), viagem: custoViagem(lojas[id], params).total }
      })
    : []

  return {
    melhor,
    base,
    poupanca: base && melhor ? Math.max(0, arredondar(base.total - melhor.total)) : 0,
    porLoja,
    semPreco: pendentes.filter((i) => custos.get(i.id).length === 0),
    aproximados: melhor ? melhor.linhas.filter((l) => l.estimado).length : 0,
    planos,
  }
}
