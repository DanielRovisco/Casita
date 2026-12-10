import assert from 'node:assert/strict'
import { emPedacos, paraEnviar } from '../sync/espelho.js'

const local = { a: { v: 1, t: 10 }, b: { v: 2, t: 5 }, c: { v: 3, t: 0 }, d: { v: 4, t: 7 } }
const remoto = { a: { v: 9, t: 8 }, b: { v: 2, t: 5 }, d: { v: 0, t: 99 } }

// só envia o que é mais recente que o servidor; nunca os valores de origem (t = 0)
assert.deepEqual(paraEnviar(local, remoto), { a: { v: 1, t: 10 } })
assert.deepEqual(paraEnviar({}, remoto), {})
assert.deepEqual(paraEnviar({ x: { v: 1, t: 3 } }, {}), { x: { v: 1, t: 3 } })
assert.deepEqual(paraEnviar({ c: { v: 3, t: 0 } }, {}), {})
// um item mexido vai completo; um item intocado nunca vai
const item = {
  'daniel.despesas.d1.@existe': { v: true, t: 0 }, 'daniel.despesas.d1.descricao': { v: 'Renda', t: 0 }, 'daniel.despesas.d1.valor': { v: 700, t: 50 },
  'daniel.despesas.d2.@existe': { v: true, t: 0 }, 'daniel.despesas.d2.valor': { v: 5, t: 0 },
}
const enviar = paraEnviar(item, {})
assert.deepEqual(Object.keys(enviar).sort(), ['daniel.despesas.d1.@existe', 'daniel.despesas.d1.descricao', 'daniel.despesas.d1.valor'])
assert.deepEqual(paraEnviar(item, enviar), {})
// campos corrompidos não rebentam
assert.deepEqual(paraEnviar({ z: { v: 1, t: NaN } }, {}), {})

assert.equal(emPedacos({}).length, 0)
const grande = Object.fromEntries(Array.from({ length: 2500 }, (_, i) => [`k${i}`, { v: i, t: 1 }]))
const partes = emPedacos(grande)
assert.deepEqual(partes.map((p) => Object.keys(p).length), [1000, 1000, 500])
console.log('ok espelho: o que enviar e como partir')
