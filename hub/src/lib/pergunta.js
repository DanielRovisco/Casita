import { SUPABASE_CHAVE, SUPABASE_URL } from '../nucleo/supabase.js'

/** Sugestões de arranque, só das apps que existem e funcionam. */
export const SUGESTOES = [
  'O que falta comprar e onde fica mais barato?',
  'Quanto gastei este mês?',
  'Quanto sobra do meu orçamento?',
  'Onde está mais barato o leite?',
]

/**
 * Faz a pergunta ao assistente. Devolve sempre { ok, texto, fontes } e nunca
 * lança: se algo falha, o texto diz o que se passa em vez de inventar.
 */
export async function perguntar({ pergunta, historico, quem, codigo, fetcher = fetch }) {
  if (codigo.trim().length < 8) {
    return { ok: false, texto: 'Liga primeiro a sincronização, com o vosso código, para eu saber de que casa falamos.', fontes: [] }
  }
  try {
    const r = await fetcher(`${SUPABASE_URL}/functions/v1/pergunta`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: SUPABASE_CHAVE },
      body: JSON.stringify({ pergunta, historico, quem, codigo }),
      signal: AbortSignal.timeout(60000),
    })
    const corpo = await r.json().catch(() => ({}))
    if (!r.ok) return { ok: false, texto: corpo.mensagem || 'Não consegui responder agora.', fontes: [] }
    return { ok: true, texto: String(corpo.resposta ?? ''), fontes: Array.isArray(corpo.fontes) ? corpo.fontes : [] }
  } catch {
    return { ok: false, texto: 'Sem ligação. Tenta outra vez daqui a pouco.', fontes: [] }
  }
}
