import { createClient } from 'npm:@supabase/supabase-js@2'
import { responder } from './orquestrador.js'

const LIMITE_DIARIO = Number(Deno.env.get('PERGUNTAS_POR_DIA') ?? 40)
const MODELO = Deno.env.get('PERGUNTA_MODELO') ?? 'claude-haiku-5-5'
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, apikey, authorization',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'content-type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS })
  if (req.method !== 'POST') return json({ erro: 'metodo' }, 405)

  const chave = Deno.env.get('ANTHROPIC_API_KEY')
  if (!chave) return json({ erro: 'assistente_nao_configurado', mensagem: 'O assistente ainda não está ligado.' }, 503)

  const corpo = await req.json().catch(() => null)
  const codigo = typeof corpo?.codigo === 'string' ? corpo.codigo : ''
  const quem = corpo?.quem
  const pergunta = typeof corpo?.pergunta === 'string' ? corpo.pergunta.trim() : ''
  if (codigo.length < 8 || !['daniel', 'camila'].includes(quem) || pergunta.length < 2 || pergunta.length > 500) {
    return json({ erro: 'pedido_invalido', mensagem: 'Não percebi o pedido.' }, 400)
  }

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

  // limite diário: antes de gastar o que quer que seja
  const { data: uso, error: erroUso } = await sb.rpc('assistente_contar', { p_codigo: codigo, p_quem: quem, p_limite: LIMITE_DIARIO })
  if (erroUso) return json({ erro: 'casa_desconhecida', mensagem: 'Código não reconhecido.' }, 403)
  if (!uso.permitido) return json({ erro: 'limite_diario', mensagem: `Chegaste ao limite de ${LIMITE_DIARIO} perguntas por hoje.` }, 429)

  // histórico curto, só texto, para as perguntas de seguimento
  const historico = Array.isArray(corpo.historico)
    ? corpo.historico.slice(-6).filter((m: any) => ['user', 'assistant'].includes(m?.role) && typeof m?.content === 'string').map((m: any) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : []

  const executar = async (funcao: string, argumentos: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(funcao, argumentos)
    if (error) throw new Error(error.message)
    return data
  }

  try {
    const r = await responder({ pergunta, historico, quem, codigo, chave, modelo: MODELO, executar })
    return json({ resposta: r.resposta, fontes: r.fontes, ferramentas: r.ferramentas.map((f: any) => f.nome) })
  } catch (e) {
    // nunca uma resposta inventada: se algo falha, diz-se
    return json({ erro: 'falha', mensagem: 'Não consegui responder agora. Tenta outra vez daqui a pouco.' }, 502)
  }
})
