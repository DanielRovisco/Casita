/** Tamanho e preço por unidade: é por aqui que se compara, nunca pelo preço da embalagem. */

const FATORES = {
  kg: ['kg', 1], g: ['kg', 0.001], gr: ['kg', 0.001],
  l: ['L', 1], lt: ['L', 1], cl: ['L', 0.01], ml: ['L', 0.001],
  un: ['un', 1], und: ['un', 1], u: ['un', 1],
}

const num = (t) => Number(String(t).replace(',', '.'))

/**
 * Lê o tamanho do nome do produto: "650ML", "6X200ML", "20UN", "1,5 KG".
 * Devolve a quantidade total já na unidade base (kg, L ou un), ou null.
 */
export function lerTamanho(nome) {
  const texto = String(nome ?? '').toLowerCase()
  const re = /(?:(\d+)\s*x\s*)?(\d+(?:[.,]\d+)?)\s*(kg|gr|g|lt|l|cl|ml|und|un|u)\b/
  const m = re.exec(texto)
  if (!m) return null
  const [unidade, fator] = FATORES[m[3]]
  const multiplicador = m[1] ? Number(m[1]) : 1
  const valor = num(m[2]) * fator * multiplicador
  if (!(valor > 0)) return null
  return { valor: Math.round(valor * 1e6) / 1e6, unidade }
}

/** €/kg, €/L ou €/un; null quando não há tamanho (nunca se inventa). */
export function precoPorUnidade(preco, tamanho) {
  if (!tamanho || !(Number(preco) >= 0)) return null
  return Math.round((Number(preco) / tamanho.valor) * 100) / 100
}
