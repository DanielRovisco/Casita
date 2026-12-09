import assert from 'node:assert/strict'
import { custosDoItem, otimizarCesto } from '../cesto.js'

const P = { consumo: 5, precoGasoleo: 1.8, valorHora: 0, minimoExtra: 3 }
const lojas = { auchan: { nome: 'Auchan', minutos: 30, km: 20 }, lidl: { nome: 'Lidl', minutos: 15, km: 10 } }
const op = (loja, preco, pu, tamanho, unidade = 'L') => ({ loja, produto: `p-${loja}`, preco, preco_unidade: pu, tamanho, unidade, url: 'u' })
const item = (id, qtd, opcoes, estado = 'pendente') => ({ id, nome: id, qtd, estado, opcoes })

// custos para o mesmo tamanho: 1 L a 0,88 vs 6 L a 5,22 (0,87/L) comparam-se ao tamanho do mais barato por unidade
{
  const c = custosDoItem(item('leite', 1, [op('auchan', 0.88, 0.88, 1), op('lidl', 5.22, 0.87, 6)]))
  assert.equal(c.find((x) => x.loja === 'lidl').custoUnitario, 5.22)
  assert.equal(c.find((x) => x.loja === 'auchan').custoUnitario, 5.28)
  assert.equal(c.every((x) => !x.aproximado), true)
}
// sem preço por unidade: preço da embalagem, marcado aproximado; unidades diferentes não se misturam
{
  const c = custosDoItem(item('x', 1, [op('auchan', 2, null, null), op('lidl', 3, 6, 0.5, 'kg')]))
  assert.equal(c.every((x) => x.aproximado || x.loja === 'lidl'), true)
  assert.equal(custosDoItem(item('y', 1, [])).length, 0)
  assert.equal(custosDoItem(item('z', 1, [{ loja: 'a', preco: 0 }])).length, 0)
}
// uma loja chega: dividir não compensa por 0,20 €
{
  const itens = [item('a', 1, [op('auchan', 1, 1, 1), op('lidl', 1.2, 1.2, 1)]), item('b', 1, [op('auchan', 2, 2, 1), op('lidl', 1.8, 1.8, 1)])]
  const r = otimizarCesto(itens, lojas, P)
  assert.equal(r.melhor.lojas.length, 1)
  assert.equal(r.melhor.lojas[0], 'lidl') // mais perto e quase igual
  assert.equal(r.poupanca, 0)
}
// dividir compensa quando a diferença paga a segunda viagem e o mínimo
{
  const itens = [item('a', 10, [op('auchan', 1, 1, 1), op('lidl', 5, 5, 1)]), item('b', 10, [op('auchan', 5, 5, 1), op('lidl', 1, 1, 1)])]
  const r = otimizarCesto(itens, lojas, P)
  assert.deepEqual([...r.melhor.lojas].sort(), ['auchan', 'lidl'])
  assert.ok(r.poupanca > 33 && r.poupanca < 34, String(r.poupanca))
  assert.equal(r.porLoja.length, 2)
  assert.equal(r.porLoja.reduce((s, l) => s + l.linhas.length, 0), 2)
}
// o custo mínimo por loja a mais trava a divisão por poupanças pequenas
{
  const itens = [item('a', 1, [op('auchan', 1, 1, 1), op('lidl', 1.5, 1.5, 1)]), item('b', 1, [op('auchan', 1.5, 1.5, 1), op('lidl', 1, 1, 1)])]
  assert.equal(otimizarCesto(itens, lojas, P).melhor.lojas.length, 1)
}
// comprados fora; itens sem preço assinalados; lista vazia não rebenta
{
  const r = otimizarCesto([item('a', 1, [op('lidl', 1, 1, 1)], 'comprado'), item('b', 1, [])], lojas, P)
  assert.equal(r.semPreco.length, 1)
  assert.equal(r.melhor, null)
  assert.equal(otimizarCesto([], lojas, P).melhor, null)
}
console.log('ok verificações do otimizador de cesto')
