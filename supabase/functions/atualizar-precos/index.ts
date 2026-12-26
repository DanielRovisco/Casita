import { createClient } from 'npm:@supabase/supabase-js@2'
import * as auchan from './auchan.js'
import * as lidl from './lidl.js'

// Uma loja = um módulo com SITEMAPS, dadosDoEndereco e analisarProduto.
const LOJAS: Record<string, any> = { auchan, lidl }

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const ATRASO_MS = 1500 // um pedido a cada 1,5 s

async function buscarXml(url: string): Promise<string> {
  const r = await fetch(url, { headers: { 'User-Agent': auchan.USER_AGENT }, signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  if (new URL(url).pathname.endsWith('.gz')) return await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).text()
  return await r.text()
}

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  // O segredo vive no Vault da base de dados; aqui só se confirma.
  const { data: autorizado } = await sb.rpc('cron_verificar', { p_segredo: req.headers.get('x-cron-secret') ?? '' })
  if (autorizado !== true) return new Response('não autorizado', { status: 401 })

  const { acao, limite } = await req.json().catch(() => ({}))

  // Quais os produtos que existem (semanal). Não toca em nomes nem EAN já conhecidos.
  if (acao === 'indexar') {
    const totais: Record<string, number> = {}
    for (const [id, loja] of Object.entries(LOJAS)) {
      totais[id] = 0
      try {
        for (const sitemap of loja.SITEMAPS) {
          const linhas = auchan.lerSitemap(await buscarXml(sitemap))
            .map((url: string) => ({ url, d: loja.dadosDoEndereco(url) }))
            .filter((x: { d: unknown }) => x.d)
            .map(({ url, d }: { url: string; d: { sku: string; nome: string } }) => ({
              store_id: id, sku: d.sku, url, name: d.nome,
            }))
          for (let i = 0; i < linhas.length; i += 1000) {
            const { error } = await sb.from('store_products').upsert(linhas.slice(i, i + 1000), {
              onConflict: 'store_id,sku', ignoreDuplicates: true,
            })
            if (error) throw new Error(error.message)
          }
          totais[id] += linhas.length
          await espera(ATRASO_MS)
        }
      } catch (e) {
        // uma loja em baixo não impede as outras
        totais[id] = -1
      }
    }
    return Response.json({ acao, totais })
  }

  // Preços de hoje, só dos produtos vigiados (os das listas e favoritos).
  if (acao === 'precos') {
    const { data: lista, error } = await sb
      .from('store_products')
      .select('id, store_id, url, last_price, last_list_price, last_seen, fetch_failures')
      .eq('watched', true)
      .in('store_id', Object.keys(LOJAS))
      .order('last_seen', { ascending: true, nullsFirst: true })
      .limit(Math.min(Number(limite) || 40, 60))
    if (error) return Response.json({ erro: error.message }, { status: 500 })

    const resumo = { lidos: 0, alterados: 0, falhas: 0 }
    for (const sp of lista ?? []) {
      await espera(ATRASO_MS)
      try {
        const p = LOJAS[sp.store_id].analisarProduto(await auchan.buscarPagina(sp.url), sp.url)
        if (!p) throw new Error('sem preço na página')
        const agora = new Date().toISOString()
        const { error: errUp } = await sb.from('store_products').update({
          name: p.name, brand: p.brand, ean: p.ean, size_value: p.size_value, size_unit: p.size_unit,
          last_price: p.price, last_unit_price: p.unit_price, last_promo_price: p.promo_price,
          last_promo_ends: p.promo_ends, last_list_price: p.list_price,
          last_seen: agora, fetch_failures: 0,
        }).eq('id', sp.id)
        if (errUp) throw new Error(`update: ${errUp.message}`)

        const mudou = sp.last_price !== p.price || sp.last_list_price !== p.list_price
        const velho = !sp.last_seen || Date.now() - Date.parse(sp.last_seen) > 20 * 3600 * 1000
        if (mudou || velho) {
          const { error: errHist } = await sb.from('price_history').insert({
            store_product_id: sp.id, price: p.price, unit_price: p.unit_price,
            promo_price: p.promo_price, promo_ends: p.promo_ends, list_price: p.list_price,
          })
          if (errHist) throw new Error(`history: ${errHist.message}`)
          resumo.alterados++
        }
        resumo.lidos++
      } catch {
        // uma falha nunca parte o resto: fica registada e o preço antigo continua a ser mostrado como tal
        await sb.from('store_products').update({ fetch_failures: (sp.fetch_failures ?? 0) + 1 }).eq('id', sp.id)
        resumo.falhas++
      }
    }
    return Response.json({ acao, ...resumo })
  }

  return Response.json({ erro: 'acao desconhecida' }, { status: 400 })
})
