import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analisarProduto, dadosDoEndereco } from '../functions/atualizar-precos/lidl.js'

const html = readFileSync(new URL('./fixtures/lidl-produto.html', import.meta.url), 'utf8')
const p = analisarProduto(html, 'https://www.lidl.pt/p/deluxe-queijo-camembert-com-leite-de-bufala/p11031120')
assert.equal(p.price, 4.79)
assert.equal(p.ean, '4056489099765')
assert.equal(p.brand, 'Deluxe')
assert.equal(p.sku, '11031120')
assert.equal(p.size_value, 0.25)
assert.equal(p.size_unit, 'kg')
assert.equal(p.unit_price, 19.16)
assert.equal(p.esgotado, true)
assert.equal(analisarProduto('<html></html>', 'u'), null)
assert.equal(analisarProduto('<script type="application/ld+json">{"@type":"Product","name":"x","offers":[{"price":"zz"}]}</script>', 'u'), null)
// sem "1 kg = ", o preço por unidade calcula-se do tamanho
const sem = analisarProduto('<script type="application/ld+json">{"@type":"Product","name":"Leite 1L","sku":"1","offers":[{"price":0.8}]}</script>', 'u')
assert.equal(sem.unit_price, 0.8)
assert.deepEqual(dadosDoEndereco('https://www.lidl.pt/p/mimosa-leite-meio-gordo/p11038070'), { sku: '11038070', nome: 'mimosa leite meio gordo' })
assert.equal(dadosDoEndereco('https://www.lidl.pt/'), null)
console.log('ok 6 verificações do adaptador do Lidl')
