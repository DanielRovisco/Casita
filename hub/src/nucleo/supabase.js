/**
 * Ligação ao Supabase das Compras inteligentes.
 *
 * A chave é a "publishable": é pública por definição e vai dentro do site.
 * As tabelas do casal estão fechadas (RLS) e só se lhes chega pelas funções,
 * que exigem o código de acesso.
 */
export const SUPABASE_URL = 'https://qihyssroqgovujctieym.supabase.co'
export const SUPABASE_CHAVE = 'sb_publishable_40jjYeop9L8qagKgKc-xpg_RsdeBYi6'

export async function chamar(funcao, argumentos, fetcher = fetch) {
  const r = await fetcher(`${SUPABASE_URL}/rest/v1/rpc/${funcao}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CHAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify(argumentos),
    signal: AbortSignal.timeout(20000),
  })
  if (!r.ok) {
    const corpo = await r.json().catch(() => ({}))
    throw new Error(corpo.message || `HTTP ${r.status}`)
  }
  return r.json()
}
