import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { analisarProduto, buscarPagina, dadosDoEndereco, lerSitemap } from '../functions/atualizar-precos/auchan.js'
import { lerTamanho, precoPorUnidade } from '../functions/atualizar-precos/unidades.js'

let n = 0
const teste = (nome, fn) => { Promise.resolve().then(fn).then(() => console.log('ok', ++n, nome)).catch((e) => { console.error('FALHOU', nome, e); process.exit(1) }) }
const fx = (f) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8')

teste('tamanhos: simples, decimais, multipack e unidades', () => {
  assert.deepEqual(lerTamanho('GELADO VIENNETTA BAUNILHA 650ML'), { valor: 0.65, unidade: 'L' })
  assert.deepEqual(lerTamanho('Arroz 1,5 KG'), { valor: 1.5, unidade: 'kg' })
  assert.deepEqual(lerTamanho('LEITE MEIO GORDO 6X1L'), { valor: 6, unidade: 'L' })
  assert.deepEqual(lerTamanho('BEBIDA 6 x 33CL'), { valor: 1.98, unidade: 'L' })
  assert.deepEqual(lerTamanho('INFUSÃO LIPTON 20UN'), { valor: 20, unidade: 'un' })
  assert.deepEqual(lerTamanho('PRESUNTO 200G'), { valor: 0.2, unidade: 'kg' })
  assert.equal(lerTamanho('AZEITE VIRGEM EXTRA'), null)
  assert.equal(lerTamanho(''), null)
  assert.equal(lerTamanho(undefined), null)
})

teste('preço por unidade: €/kg, €/L, €/un; sem tamanho não se inventa', () => {
  assert.equal(precoPorUnidade(3.99, { valor: 0.65, unidade: 'L' }), 6.14)
  assert.equal(precoPorUnidade(2.54, { valor: 20, unidade: 'un' }), 0.13)
  assert.equal(precoPorUnidade(1.2, { valor: 1.98, unidade: 'L' }), 0.61)
  assert.equal(precoPorUnidade(3, null), null)
  assert.equal(precoPorUnidade('x', { valor: 1, unidade: 'kg' }), null)
})

teste('página normal: preço, EAN, marca, sem promoção', () => {
  const p = analisarProduto(fx('auchan-normal.html'), 'https://www.auchan.pt/pt/x/483.html')
  assert.equal(p.price, 3.99)
  assert.equal(p.ean, '8000920200025')
  assert.equal(p.brand, 'VIENNETTA')
  assert.equal(p.sku, '483')
  assert.equal(p.size_unit, 'L')
  assert.equal(p.unit_price, 6.14)
  assert.equal(p.promo_price, null)
  assert.equal(p.list_price, null)
})

teste('página com desconto: preço de referência e validade', () => {
  const p = analisarProduto(fx('auchan-promocao.html'), 'https://www.auchan.pt/pt/x/582831.html')
  assert.equal(p.price, 2.54)
  assert.equal(p.list_price, 3.64)
  assert.equal(p.promo_price, 2.54)
  assert.equal(p.promo_ends, '2026-12-22')
  assert.equal(p.ean, '8722700472476')
  assert.equal(p.unit_price, 0.13)
})

teste('páginas inválidas dão null, não lixo', () => {
  assert.equal(analisarProduto('<html></html>', 'u'), null)
  assert.equal(analisarProduto('<script type="application/ld+json">{nao json</script>', 'u'), null)
  assert.equal(analisarProduto('<script type="application/ld+json">{"@type":"Product","name":"X","offers":{"price":"abc"}}</script>', 'u'), null)
  assert.equal(analisarProduto('<script type="application/ld+json">{"@type":"Organization"}</script>', 'u'), null)
  assert.equal(analisarProduto('', 'u'), null)
})

teste('referência menor ou igual ao preço não conta como desconto', () => {
  const html = '<script type="application/ld+json">{"@type":"Product","name":"X 1KG","sku":"1","offers":{"price":"2.00"}}</script><span>PVPR: 2,00 &euro;</span>'
  const p = analisarProduto(html, 'https://x/y/1.html')
  assert.equal(p.promo_price, null)
  assert.equal(p.unit_price, 2)
})

teste('sitemap e endereço', () => {
  const xml = '<urlset><url><loc>https://www.auchan.pt/pt/a/b/gelado-viennetta-baunilha-650ml/483.html</loc></url><url><loc> https://www.auchan.pt/pt/c/d/leite-1l/12.html </loc></url></urlset>'
  const urls = lerSitemap(xml)
  assert.equal(urls.length, 2)
  assert.deepEqual(dadosDoEndereco(urls[0]), { sku: '483', nome: 'gelado viennetta baunilha 650ml' })
  assert.equal(dadosDoEndereco('https://www.auchan.pt/'), null)
})

teste('o pedido identifica-se e falha com erro claro', async () => {
  let cabecalhos
  const html = await buscarPagina('https://x', async (_u, o) => { cabecalhos = o.headers; return { ok: true, text: async () => 'olá' } })
  assert.equal(html, 'olá')
  assert.match(cabecalhos['User-Agent'], /^NinhoPessoal\//)
  await assert.rejects(buscarPagina('https://x', async () => ({ ok: false, status: 403 })), /HTTP 403/)
})
