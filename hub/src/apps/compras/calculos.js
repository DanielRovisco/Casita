/** Contas da lista de compras: quanto custa ir a uma loja e onde compensa comprar. */

export const idPreco = (produtoId, lojaId) => `${produtoId}~${lojaId}`

const arredondar = (n) => Math.round(n * 100) / 100

/** Custo de ir e voltar: combustível e, se se quiser, o tempo. */
export function custoViagem(loja, { consumo = 0, precoGasoleo = 0, valorHora = 0 }) {
  const km = Math.max(0, Number(loja.km) || 0)
  const minutos = Math.max(0, Number(loja.minutos) || 0)
  const combustivel = 2 * km * (consumo / 100) * precoGasoleo
  const tempo = 2 * (minutos / 60) * valorHora
  return { combustivel: arredondar(combustivel), tempo: arredondar(tempo), total: arredondar(combustivel + tempo) }
}

function tabelaDePrecos(precos) {
  const mapa = new Map()
  for (const p of precos) {
    const valor = Number(p.valor)
    if (!(valor > 0)) continue
    if (!mapa.has(p.produtoId)) mapa.set(p.produtoId, new Map())
    mapa.get(p.produtoId).set(p.lojaId, valor)
  }
  return mapa
}

const subconjuntos = (lojas) => {
  const resultado = []
  for (let mascara = 1; mascara < 1 << lojas.length; mascara++) {
    resultado.push(lojas.filter((_, i) => mascara & (1 << i)))
  }
  return resultado
}

/** Um plano: as lojas a visitar e o que se paga em cada produto. */
export function avaliarPlano(itens, lojasDoPlano, tabela, params) {
  const ids = new Set(lojasDoPlano.map((l) => l.id))
  const linhas = []
  let produtos = 0

  for (const item of itens) {
    const conhecidos = tabela.get(item.id) ?? new Map()
    const qtd = Math.max(1, Number(item.qtd) || 1)
    let melhor = null
    for (const [lojaId, valor] of conhecidos) {
      if (ids.has(lojaId) && (melhor === null || valor < melhor.valor)) melhor = { lojaId, valor }
    }

    if (melhor) {
      produtos += melhor.valor * qtd
      linhas.push({ produtoId: item.id, lojaId: melhor.lojaId, unitario: melhor.valor, total: arredondar(melhor.valor * qtd), estimado: false })
    } else if (conhecidos.size > 0) {
      // prudente: sem preço na loja, conta-se o mais caro que se conhece, para uma loja por medir nunca parecer melhor
      const alto = Math.max(...conhecidos.values())
      produtos += alto * qtd
      linhas.push({ produtoId: item.id, lojaId: null, unitario: arredondar(alto), total: arredondar(alto * qtd), estimado: true })
    } else {
      linhas.push({ produtoId: item.id, lojaId: null, unitario: 0, total: 0, estimado: false, semPreco: true })
    }
  }

  const viagens = lojasDoPlano.reduce((soma, l) => soma + custoViagem(l, params).total, 0)
  return {
    lojas: lojasDoPlano.map((l) => l.id),
    linhas,
    produtos: arredondar(produtos),
    viagens: arredondar(viagens),
    total: arredondar(produtos + viagens),
    estimativas: linhas.filter((l) => l.estimado).length,
    semPreco: linhas.filter((l) => l.semPreco).length,
  }
}

/**
 * Compara todas as combinações de lojas (até 6 lojas) e diz qual sai mais barata
 * contando as viagens, e quanto se poupa em relação a ir só à loja mais perto.
 */
export function compararPlanos(produtos, lojas, precos, params) {
  const itens = produtos.filter((p) => !p.comprado)
  const tabela = tabelaDePrecos(precos)
  const usaveis = lojas.slice(0, 6)

  const planos = subconjuntos(usaveis)
    .map((grupo) => avaliarPlano(itens, grupo, tabela, params))
    .sort((a, b) => a.total - b.total || a.lojas.length - b.lojas.length)

  const maisPerto = [...usaveis].sort((a, b) => a.minutos - b.minutos)[0] ?? null
  const base = maisPerto ? planos.find((p) => p.lojas.length === 1 && p.lojas[0] === maisPerto.id) : null
  const melhor = planos[0] ?? null

  const porLoja = usaveis.map((loja) => {
    const plano = planos.find((p) => p.lojas.length === 1 && p.lojas[0] === loja.id)
    return {
      loja,
      plano,
      viagem: custoViagem(loja, params),
      // positivo: sair a este supermercado poupa dinheiro face ao mais perto
      liquido: base && plano ? arredondar(base.total - plano.total) : 0,
    }
  })

  return {
    itens: itens.length,
    melhor,
    base,
    maisPerto,
    poupanca: base && melhor ? arredondar(base.total - melhor.total) : 0,
    porLoja,
    planos,
  }
}

/** Para a aba de preços: o mais barato de cada produto e a diferença para o mais caro. */
export function resumoDoProduto(produtoId, precos, lojas) {
  const nomes = new Map(lojas.map((l) => [l.id, l.nome]))
  const lista = precos
    .filter((p) => p.produtoId === produtoId && Number(p.valor) > 0 && nomes.has(p.lojaId))
    .map((p) => ({ lojaId: p.lojaId, valor: Number(p.valor), data: p.data }))
    .sort((a, b) => a.valor - b.valor)
  if (lista.length === 0) return { lista, maisBarato: null, diferenca: 0 }
  return { lista, maisBarato: lista[0], diferenca: arredondar(lista[lista.length - 1].valor - lista[0].valor) }
}
