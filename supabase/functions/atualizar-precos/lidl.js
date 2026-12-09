import { lerTamanho, precoPorUnidade } from './unidades.js'

export const LOJA = 'lidl'
export const SITEMAPS = ['https://www.lidl.pt/p/export/PT/pt/product_sitemap.xml.gz']

const decimal = (t) => {
  const n = Number(String(t).replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** O código e um nome legível: https://www.lidl.pt/p/mimosa-leite-meio-gordo/p11038070 */
export function dadosDoEndereco(url) {
  const m = /\/p\/([^/]+)\/p(\d+)\/?(?:\?.*)?$/.exec(String(url))
  return m ? { sku: m[2], nome: m[1].replace(/-/g, ' ') } : null
}

/**
 * Página de produto do Lidl. O preço e o EAN vêm nos dados estruturados; o
 * tamanho ("Emb. 250 g") e o preço por unidade ("1 kg = 19,16") vêm no HTML.
 * Devolve null se não houver produto com preço.
 */
export function analisarProduto(html, url) {
  let produto = null
  for (const [, texto] of String(html).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const d = JSON.parse(texto)
      if (d && d['@type'] === 'Product') { produto = d; break }
    } catch { /* ignora */ }
  }
  if (!produto) return null

  const oferta = Array.isArray(produto.offers) ? produto.offers[0] : produto.offers
  const preco = decimal(oferta?.price)
  if (preco === null) return null

  const nome = String(produto.name ?? '').trim()
  const emb = /Emb\.\s*([\d.,]+\s*(?:kg|g|gr|ml|cl|l|un|und))\b/i.exec(html)
  const tamanho = lerTamanho(emb ? emb[1] : nome)
  const porUnidade = /1\s*(kg|l)\s*=\s*([\d.,]+)/i.exec(html)
  const gtin = Array.isArray(produto.gtin13) ? produto.gtin13[0] : produto.gtin13 ?? produto.gtin
  const ean = /^\d{8,14}$/.test(String(gtin ?? '')) ? String(gtin) : null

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
    unit_price: porUnidade ? decimal(porUnidade[2]) : precoPorUnidade(preco, tamanho),
    list_price: null,
    promo_price: null,
    promo_ends: null,
    esgotado: /OutOfStock/.test(String(oferta?.availability ?? '')),
  }
}
