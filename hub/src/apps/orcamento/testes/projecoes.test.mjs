import assert from 'node:assert/strict'
import { mesesParaObjetivo, projecaoCarro, projecaoCasa, projecaoTotal, resumoMes } from '../projecoes.js'
import { saldoCasa } from '../calculos.js'

const agora = new Date(2026, 11, 12, 12).getTime()
const casa = { saldo: 10000, saldoDesde: agora, taxaAnual: 2.4, objetivo: 12000 }
const carro = { valor: 3000, ganho3Meses: 90, retorno: 5, objetivo: 0 }

// a casa: começa no saldo de hoje, só sobe, e ao fim de um ano rende o APY
const p = projecaoCasa(casa, 12, agora)
assert.equal(p.length, 13)
assert.ok(Math.abs(p[0].valor - 10000) < 1e-6)
assert.ok(p.every((x, i) => i === 0 || x.valor > p[i - 1].valor))
assert.ok(Math.abs(p[12].valor - 10240) < 15, String(p[12].valor)) // ≈ 2,4% ao ano (365 dias vs 12×30,4375)
assert.equal(saldoCasa(casa, p[6].t), p[6].valor)

// o carro: linear ao ritmo dos 3 meses
const c = projecaoCarro(carro, 12, agora)
assert.equal(c[0].valor, 3000)
assert.equal(c[12].valor, 3000 + 30 * 12)
assert.equal(projecaoCarro({ ...carro, ganho3Meses: -30 }, 3, agora)[3].valor, 2970)

// total = soma
const t = projecaoTotal({ casa, carro }, 12, agora)
assert.ok(Math.abs(t[12].valor - (p[12].valor + c[12].valor)) < 1e-9)

// meses até ao objetivo: logaritmo dos juros; casos em que não se aplica
const m = mesesParaObjetivo(casa, agora)
assert.ok(m >= 91 && m <= 93, String(m)) // ln(1,2)/ln(1,024) ≈ 7,7 anos ≈ 92 meses
assert.equal(mesesParaObjetivo({ ...casa, objetivo: 0 }, agora), null)
assert.equal(mesesParaObjetivo({ ...casa, objetivo: 9000 }, agora), null) // já atingido
assert.equal(mesesParaObjetivo({ ...casa, taxaAnual: 0 }, agora), null)
assert.equal(mesesParaObjetivo({ ...casa, saldo: 0 }, agora), null)
assert.equal(mesesParaObjetivo({ ...casa, saldo: 1, objetivo: 1e9, taxaAnual: 0.01 }, agora), null) // demasiado longe

// o mês dos dois
const orc = (r, d) => ({ contaCorrente: 0, rendimentos: r, despesas: d })
const r = (valor, confirmado = false, recorrente = false) => ({ id: String(Math.random()), descricao: 'x', valor, confirmado, recorrente })
const d = (valor, categoria, confirmado = false, recorrente = false) => ({ ...r(valor, confirmado, recorrente), categoria })
const estado = {
  categorias: [{ id: 'a', nome: 'A', cor: '#111' }, { id: 'b', nome: 'B', cor: '#222' }, { id: 'v', nome: 'Vazia', cor: '#333' }],
  daniel: orc([r(1000, true)], [d(300, 'a', true, true), d(100, 'b')]),
  camila: orc([r(500)], [d(200, 'a'), d(50, 'b', true)]),
}
const s = resumoMes(estado)
assert.equal(s.rendimentos, 1500)
assert.equal(s.despesas, 650)
assert.equal(s.sobra, 850)
assert.equal(s.recebido, 1000)
assert.equal(s.pago, 350)
assert.equal(s.fixas, 300)
assert.ok(Math.abs(s.taxaPoupanca - (850 / 1500) * 100) < 1e-9)
assert.deepEqual(s.categorias.map((x) => [x.id, x.total]), [['a', 500], ['b', 150]]) // sem a categoria vazia, da maior para a menor
assert.ok(Math.abs(s.categorias[0].fatia - (500 / 650) * 100) < 1e-9)
assert.equal(s.pessoas.length, 2)
// sem rendimentos não há divisão por zero
const vazio = resumoMes({ categorias: [], daniel: orc([], []), camila: orc([], []) })
assert.equal(vazio.taxaPoupanca, 0)
assert.deepEqual(vazio.categorias, [])
console.log('ok projeções e resumo do mês')
