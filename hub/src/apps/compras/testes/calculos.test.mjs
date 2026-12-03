import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compararPlanos, custoViagem, idPreco, resumoDoProduto } from '../calculos.js'
import { buscarPostos, custoDeEncher, haversine, normalizarPostos, ordenarPostos, parsePreco } from '../combustivel.js'

let n = 0
const teste = (nome, fn) => { Promise.resolve().then(fn).then(() => console.log('ok', ++n, nome)).catch((e) => { console.error('FALHOU', nome, e); process.exit(1) }) }

const P = { consumo: 5, precoGasoleo: 1.8, valorHora: 0 }

teste('custo de viagem: ida e volta', () => {
  // 10 km, 5 l/100 km, 1,8 €/l => 2*10*0,05*1,8 = 1,80
  assert.equal(custoViagem({ km: 10, minutos: 15 }, P).total, 1.8)
  assert.equal(custoViagem({ km: 10, minutos: 30 }, { ...P, valorHora: 10 }).total, 11.8)
  assert.equal(custoViagem({ km: -3, minutos: NaN }, P).total, 0)
})

const lojas = [
  { id: 'c', nome: 'Continente', minutos: 15, km: 10 },
  { id: 'l', nome: 'Leclerc', minutos: 15, km: 10 },
  { id: 'a', nome: 'Auchan', minutos: 30, km: 25 },
]
const prod = (id, qtd = 1, comprado = false) => ({ id, nome: id, qtd, comprado })
const preco = (p, l, valor) => ({ id: idPreco(p, l), produtoId: p, lojaId: l, valor, data: '2026-12-01' })

teste('mais barato ao pé: não compensa ir longe por pouco', () => {
  const r = compararPlanos([prod('x')], lojas, [preco('x', 'c', 5), preco('x', 'a', 4.9)], P)
  assert.deepEqual(r.melhor.lojas, ['c'])
  assert.equal(r.poupanca, 0)
})

teste('compensa ir longe quando a diferença paga a viagem', () => {
  const r = compararPlanos([prod('x', 20)], lojas, [preco('x', 'c', 5), preco('x', 'a', 4)], P)
  // produtos 100 vs 80; viagem Auchan 2*25*0,05*1,8 = 4,5; Continente 1,8
  assert.deepEqual(r.melhor.lojas, ['a'])
  assert.equal(r.base.total, 101.8)
  assert.equal(r.melhor.total, 84.5)
  assert.equal(r.poupanca, 17.3)
})

teste('dividir por duas lojas só quando compensa', () => {
  const precos = [preco('x', 'c', 1), preco('x', 'l', 9), preco('y', 'l', 1), preco('y', 'c', 9)]
  const r = compararPlanos([prod('x', 10), prod('y', 10)], lojas, precos, P)
  assert.deepEqual([...r.melhor.lojas].sort(), ['c', 'l'])
  assert.equal(r.melhor.produtos, 20)
})

teste('produto sem preço na loja: estimativa prudente assinalada; sem preço nenhum: excluído', () => {
  const r = compararPlanos([prod('x'), prod('z')], lojas, [preco('x', 'a', 3), preco('x', 'l', 5)], P)
  const soC = r.planos.find((p) => p.lojas.join() === 'c')
  assert.equal(soC.estimativas, 1)
  assert.equal(soC.semPreco, 1)
  assert.equal(soC.linhas.find((l) => l.produtoId === 'x').unitario, 5)
  assert.equal(soC.produtos, 5)
})

teste('comprados não entram, quantidade multiplica, lista vazia não rebenta', () => {
  const r = compararPlanos([prod('x', 3, true), prod('y', 2)], lojas, [preco('x', 'c', 100), preco('y', 'c', 2)], P)
  assert.equal(r.itens, 1)
  assert.equal(r.base.produtos, 4)
  const vazio = compararPlanos([], [], [], P)
  assert.equal(vazio.melhor, null)
  assert.equal(compararPlanos([prod('x')], lojas, [], P).melhor.produtos, 0)
})

teste('preços inválidos ignorados; resumo do produto', () => {
  const precos = [preco('x', 'c', 0), preco('x', 'l', -2), preco('x', 'a', 3), preco('x', 'c', 4)]
  const r = resumoDoProduto('x', precos.slice(0, 3), lojas)
  assert.equal(r.maisBarato.lojaId, 'a')
  const s = resumoDoProduto('x', [preco('x', 'c', 5), preco('x', 'a', 3.5)], lojas)
  assert.equal(s.diferenca, 1.5)
  assert.equal(resumoDoProduto('q', [], lojas).maisBarato, null)
})

teste('6 lojas: 63 planos', () => {
  const seis = Array.from({ length: 6 }, (_, i) => ({ id: 'l' + i, nome: 'L' + i, minutos: 10 + i, km: 5 + i }))
  assert.equal(compararPlanos([prod('x')], seis, [preco('x', 'l0', 1)], P).planos.length, 63)
})

const amostra = JSON.parse(readFileSync(new URL('./dgeg-amostra.json', import.meta.url)))

teste('preço da DGEG em texto', () => {
  assert.equal(parsePreco('1,865 €'), 1.865)
  assert.equal(parsePreco(''), 0)
  assert.equal(parsePreco(null), 0)
})

teste('dados reais da DGEG normalizam-se', () => {
  for (const marca of ['40', '72', '11']) {
    const postos = normalizarPostos(amostra[marca])
    assert.ok(postos.length > 0)
    for (const p of postos) {
      assert.ok(p.preco > 0.8 && p.preco < 4, `preço implausível ${p.preco}`)
      assert.ok(p.lat > 36 && p.lat < 43 && p.lon < -6 && p.lon > -10, 'fora de Portugal')
    }
  }
})

teste('haversine: Porto-Lisboa ~274 km', () => {
  const d = haversine({ lat: 41.1579, lon: -8.6291 }, { lat: 38.7223, lon: -9.1393 })
  assert.ok(d > 268 && d < 280, d)
  assert.equal(haversine({ lat: 1, lon: 1 }, { lat: 1, lon: 1 }), 0)
})

teste('ordenar postos: o desvio pesa', () => {
  const casa = { lat: 41.0, lon: -8.5 }
  const postos = [
    { id: 1, preco: 1.8, lat: 41.0, lon: -8.5 },
    { id: 2, preco: 1.7, lat: 41.45, lon: -8.5 },
    { id: 3, preco: 1.79, lat: 41.01, lon: -8.5 },
  ]
  const r = ordenarPostos(postos, casa, { litros: 40, consumo: 5.5, precoRef: 1.8 })
  assert.equal(r[0].posto.id, 3)
  assert.equal(ordenarPostos(postos, casa, { litros: 40, consumo: 5.5, precoRef: 1.8 }, 10).length, 2)
  const c = custoDeEncher(postos[1], casa, { litros: 40, consumo: 5.5, precoRef: 1.8 })
  assert.ok(c.desvio > 12 && c.desvio < 14, c.desvio)
})

teste('buscarPostos com resposta simulada e erro HTTP', async () => {
  const ok = await buscarPostos(40, async (url) => {
    assert.ok(url.includes('idMarca=40') && url.includes('2101'))
    return { ok: true, json: async () => amostra['40'] }
  })
  assert.ok(ok.length > 0)
  await assert.rejects(buscarPostos(40, async () => ({ ok: false, status: 500 })))
})

if (process.env.DGEG_AO_VIVO) {
  teste('API real da DGEG responde com o formato esperado', async () => {
    const postos = await buscarPostos(40)
    assert.ok(postos.length >= 10)
  })
}
