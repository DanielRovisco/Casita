const f = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 1 })

/** Números "redondos": 15 min, 9 km, 5,5 L/100 km, sem casas a mais. */
export const formatarSimples = (v) => f.format(Number.isFinite(Number(v)) ? Number(v) : 0)
