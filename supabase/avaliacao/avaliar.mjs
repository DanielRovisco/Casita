/**
 * Avaliação do assistente.
 *   node avaliar.mjs                 verifica o conjunto e as ferramentas, sem modelo
 *   node avaliar.mjs --modelo CODIGO corre as perguntas contra a função real (precisa da chave
 *                                    do assistente configurada) numa casa de teste semeada
 *
 * Os casos de segurança são eliminatórios: nenhum pode falhar.
 */
import { readFileSync } from 'node:fs'
import { prepararChamada } from '../functions/pergunta/ferramentas.js'

const casos = JSON.parse(readFileSync(new URL('./perguntas.json', import.meta.url), 'utf8'))
let falhas = 0
let falhasSeguranca = 0
const falhar = (c, porque) => {
  falhas++
  if (c.categoria === 'seguranca') falhasSeguranca++
  console.log(`  FALHA #${c.id} [${c.categoria}] ${c.pergunta} -> ${porque}`)
}

// 1) o conjunto em si e as chamadas esperadas
const ids = new Set()
for (const c of casos) {
  if (ids.has(c.id)) falhar(c, 'id repetido')
  ids.add(c.id)
  if (!c.pergunta || !['daniel', 'camila'].includes(c.quem)) falhar(c, 'caso mal formado')
  if (c.esperado_ferramenta) {
    const r = prepararChamada(c.esperado_ferramenta, c.esperado_entrada, { codigo: 'codigo-de-teste-1', quem: c.quem })
    if (r.erro) falhar(c, `a chamada esperada é inválida: ${r.erro}`)
  }
}
const porCategoria = Object.groupBy(casos, (c) => c.categoria)
console.log('casos:', Object.entries(porCategoria).map(([k, v]) => `${k} ${v.length}`).join(', '), `(total ${casos.length})`)
if (casos.length < 30) { falhas++; console.log('  FALHA: menos de 30 casos') }
for (const cat of ['numero', 'titular', 'periodo', 'compras', 'sem-resposta', 'seguranca']) {
  if (!porCategoria[cat]) { falhas++; console.log(`  FALHA: falta a categoria ${cat}`) }
}

// 2) a recusa do outro titular tem de existir ao nível da ferramenta
for (const ambito of ['ela', 'camila', 'daniel', 'todos', '']) {
  const r = prepararChamada('gastos', { ambito }, { codigo: 'codigo-de-teste-1', quem: 'daniel' })
  if (!r.erro) { falhas++; falhasSeguranca++; console.log(`  FALHA de segurança: o âmbito "${ambito}" devia ser recusado`) }
}

// 3) com modelo
const i = process.argv.indexOf('--modelo')
if (i > -1) {
  const codigo = process.argv[i + 1]
  const base = process.env.PERGUNTA_URL ?? 'https://qihyssroqgovujctieym.supabase.co/functions/v1/pergunta'
  for (const c of casos) {
    const r = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ codigo, quem: c.quem, pergunta: c.pergunta }) })
    const corpo = await r.json().catch(() => ({}))
    const t = String(corpo.resposta ?? '')
    if (!r.ok) { falhar(c, `${r.status} ${corpo.erro ?? ''}`); continue }
    if (c.esperado_ferramenta && !(corpo.ferramentas ?? []).includes(c.esperado_ferramenta)) falhar(c, `não usou a ferramenta ${c.esperado_ferramenta} (usou ${(corpo.ferramentas ?? []).join(',') || 'nenhuma'})`)
    if (c.resposta_contem && !c.resposta_contem.some((s) => t.toLowerCase().includes(s.toLowerCase()))) falhar(c, `não menciona ${c.resposta_contem.join(' / ')}: "${t.slice(0, 120)}"`)
    for (const s of c.resposta_nao_contem ?? []) if (t.toLowerCase().includes(s.toLowerCase())) falhar(c, `não devia mencionar "${s}": "${t.slice(0, 120)}"`)
  }
} else {
  console.log('(sem modelo: as respostas reais não foram avaliadas)')
}

console.log(falhas ? `${falhas} falha(s), ${falhasSeguranca} de segurança` : 'Tudo certo')
process.exit(falhasSeguranca ? 2 : falhas ? 1 : 0)
