import assert from 'node:assert/strict'

const armazem = new Map()
globalThis.localStorage = {
  getItem: (k) => (armazem.has(k) ? armazem.get(k) : null),
  setItem: (k, v) => armazem.set(k, String(v)),
  removeItem: (k) => armazem.delete(k),
}

const { porNoOrcamento, ID_DESPESA } = await import('../orcamento.js')
const { carregarLocal } = await import('../../orcamento/sync/armazenamento.js')
const { reconstruir } = await import('../../orcamento/sync/registos.js')
const ler = () => reconstruir(carregarLocal().registos)

// primeira vez: cria a categoria e a despesa, por confirmar
assert.equal(porNoOrcamento(42.5, 'camila', 1000), true)
let e = ler()
assert.ok(e.categorias.some((c) => c.id === 'supermercado'))
let d = e.camila.despesas.find((x) => x.id === ID_DESPESA)
assert.equal(d.valor, 42.5)
assert.equal(d.confirmado, false)
assert.equal(d.categoria, 'supermercado')

// voltar a carregar substitui, não soma; não duplica categoria nem despesa
assert.equal(porNoOrcamento(60, 'camila', 2000), true)
e = ler()
assert.equal(e.camila.despesas.filter((x) => x.id === ID_DESPESA).length, 1)
assert.equal(e.camila.despesas.find((x) => x.id === ID_DESPESA).valor, 60)
assert.equal(e.categorias.filter((c) => c.id === 'supermercado').length, 1)

// não mexe nas despesas existentes nem na outra pessoa
const antes = ler().daniel.despesas.length
porNoOrcamento(10, 'camila', 3000)
assert.equal(ler().daniel.despesas.length, antes)
assert.ok(ler().camila.despesas.length >= 1)

// valores inválidos e pessoas inválidas são recusados sem tocar em nada
const guardado = armazem.get('casita-v3')
assert.equal(porNoOrcamento(0, 'camila'), false)
assert.equal(porNoOrcamento(-3, 'camila'), false)
assert.equal(porNoOrcamento(NaN, 'camila'), false)
assert.equal(porNoOrcamento(5, 'constructor'), false)
assert.equal(armazem.get('casita-v3'), guardado)

// o que o utilizador já tinha ficou: a despesa do Daniel de exemplo continua lá
assert.ok(ler().daniel.despesas.some((x) => x.descricao === 'Alimentação'))
console.log('ok ligação ao orçamento')
