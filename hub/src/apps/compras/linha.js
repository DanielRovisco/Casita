/**
 * Texto livre -> o que se procura e quantas unidades.
 *   "leite meio gordo 6x"  -> { nome: 'leite meio gordo', qtd: 6 }
 *   "2 kg arroz"           -> { nome: '2kg arroz', qtd: 1 }   (o tamanho é parte do que se procura)
 *   "detergente loiça"     -> { nome: 'detergente loiça', qtd: 1 }
 */
const num = (t) => Number(String(t).replace(',', '.'))
const limpar = (t) => t.replace(/\s+/g, ' ').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')

export function normalizarLinha(texto) {
  let resto = ` ${String(texto ?? '')} `
  let qtd = 1

  // 6x, x6, 6 x
  const multi = /\s(\d{1,3})\s*x(?=\s)|\sx\s*(\d{1,3})(?=\s)/i.exec(resto)
  if (multi) {
    qtd = Number(multi[1] ?? multi[2])
    resto = resto.replace(multi[0], ' ')
  } else {
    // 6un, 6 unidades
    const un = /\s(\d{1,3})\s*(?:un|uni|unid|unidades?)(?=\s)/i.exec(resto)
    if (un) {
      qtd = Number(un[1])
      resto = resto.replace(un[0], ' ')
    }
  }

  // tamanho (kg, g, l, cl, ml): fica no nome, junto, para acertar no produto
  resto = resto.replace(/\s(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|lt|cl|ml)(?=\s)/gi, (_, n, u) => ` ${n}${u.toLowerCase()}`)

  // número solto no início ou no fim
  if (qtd === 1) {
    const solto = /^\s(\d{1,2})(?=\s)|(?<=\s)(\d{1,2})\s$/.exec(resto)
    if (solto && /[a-zà-ú]/i.test(resto.replace(solto[0], ''))) {
      qtd = Number(solto[1] ?? solto[2])
      resto = resto.replace(solto[0], ' ')
    }
  }

  const nome = limpar(resto)
  return { nome: nome || limpar(String(texto ?? '')), qtd: qtd > 0 ? qtd : 1 }
}
