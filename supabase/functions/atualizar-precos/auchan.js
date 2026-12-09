import { lerTamanho, precoPorUnidade } from './unidades.js'

export const LOJA = 'auchan'
export const SITEMAPS = ['https://www.auchan.pt/sitemap_0-product.xml', 'https://www.auchan.pt/sitemap_1-product.xml']
export const USER_AGENT = 'NinhoPessoal/0.1 (projeto pessoal de comparacao de precos; uso privado)'

const decimal = (t) => {
  const n = Number(String(t).replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Os URLs de produto de um sitemap. */
export function lerSitemap(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
}

/** O código e um nome legível a partir do endereço: .../gelado-viennetta-baunilha-650ml/483.html */
export function dadosDoEndereco(url) {
  const m = /\/([^/]+)\/([^/]+)\.html(?:\?.*)?$/.exec(String(url))
  if (!m) return null
  return { sku: m[2], nome: m[1].replace(/-/g, ' ') }
}

/**
 * Lê uma página de produto do Auchan. Devolve null se a página não tiver um
 * produto com preço (nunca se adivinha): quem chama conta isso como falha.
 */
export function analisarProduto(html, url) {
  const blocos = [...String(html).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  let produto = null
  for (const [, texto] of blocos) {
    try {
      const d = JSON.parse(texto)
      if (d && d['@type'] === 'Product') { produto = d; break }
    } catch { /* bloco que não é JSON: ignora */ }
  }
  if (!produto) return null

  const oferta = Array.isArray(produto.offers) ? produto.offers[0] : produto.offers
  const preco = decimal(oferta?.price)
  if (preco === null) return null

  const referencia = /PVPR:\s*([\d.,]+)/.exec(html)
  const listPrice = referencia ? decimal(referencia[1]) : null
  const comDesconto = listPrice !== null && listPrice > preco
  const validade = /^\d{4}-\d{2}-\d{2}$/.test(oferta?.priceValidUntil ?? '') ? oferta.priceValidUntil : null

  const nome = String(produto.name ?? '').trim()
  const tamanho = lerTamanho(nome)
  const ean = /^\d{8,14}$/.test(String(produto.gtin ?? '')) ? String(produto.gtin) : null

  return {
    store_id: LOJA,
    sku: String(produto.sku ?? dadosDoEndereco(url)?.sku ?? ''),
    url,
    name: nome,
    brand: produto.brand?.name ?? null,
    ean,
    size_value: tamanho?.valor ?? null,
    size_unit: tamanho?.unidade ?? null,
    price: preco,
    unit_price: precoPorUnidade(preco, tamanho),
    list_price: comDesconto ? listPrice : null,
    promo_price: comDesconto ? preco : null,
    promo_ends: comDesconto ? validade : null,
  }
}

/** Pedido cortês: User-Agent identificável e limite de tempo. */
export async function buscarPagina(url, fetcher = fetch) {
  const r = await fetcher(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'pt-PT,pt;q=0.9' },
    signal: AbortSignal.timeout(20000),
  })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.text()
}
