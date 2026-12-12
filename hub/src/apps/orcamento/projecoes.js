import { diasAteFimDoMes, fatorDiario, saldoCasa, totaisOrcamento } from './calculos.js'

const DIA_MS = 86400000
const MES_DIAS = 30.4375

/** A casa ao longo dos próximos meses: só juros certos, sem entradas novas. */
export function projecaoCasa(casa, meses, agora = Date.now()) {
  return Array.from({ length: meses + 1 }, (_, m) => {
    const t = agora + Math.round(m * MES_DIAS) * DIA_MS
    return { t, valor: saldoCasa(casa, t) }
  })
}

/** O carro ao ritmo dos últimos 3 meses (a mesma conta da estimativa de fim de mês). */
export function projecaoCarro(carro, meses, agora = Date.now()) {
  return Array.from({ length: meses + 1 }, (_, m) => ({
    t: agora + Math.round(m * MES_DIAS) * DIA_MS,
    valor: carro.valor + (carro.ganho3Meses / 3) * m,
  }))
}

/** Património (casa + carro) mês a mês. */
export function projecaoTotal(estado, meses, agora = Date.now()) {
  const casa = projecaoCasa(estado.casa, meses, agora)
  const carro = projecaoCarro(estado.carro, meses, agora)
  return casa.map((p, i) => ({ t: p.t, valor: p.valor + carro[i].valor, casa: p.valor, carro: carro[i].valor }))
}

/**
 * Meses até a casa chegar ao objetivo só com juros. null quando não se aplica
 * (sem objetivo, já atingido, saldo ou taxa sem juros) ou quando passa de 50 anos.
 */
export function mesesParaObjetivo(casa, agora = Date.now()) {
  const saldo = saldoCasa(casa, agora)
  if (!(casa.objetivo > 0) || !(saldo > 0) || saldo >= casa.objetivo || !(casa.taxaAnual > 0)) return null
  const dias = Math.log(casa.objetivo / saldo) / Math.log(fatorDiario(casa.taxaAnual))
  const meses = dias / MES_DIAS
  return Number.isFinite(meses) && meses <= 600 ? Math.ceil(meses) : null
}

/** O mês dos dois juntos: o que entra, o que sai, o que sobra e para onde vai. */
export function resumoMes(estado) {
  const pessoas = ['daniel', 'camila'].map((id) => ({ id, ...totaisOrcamento(estado[id], estado.categorias) }))
  const soma = (campo) => pessoas.reduce((s, p) => s + p[campo], 0)
  const rendimentos = soma('rendimentos')
  const despesas = soma('despesas')

  const categorias = estado.categorias
    .map((c) => ({ ...c, total: pessoas.reduce((s, p) => s + (p.porCategoria.find((x) => x.id === c.id)?.total ?? 0), 0) }))
    .filter((c) => c.total > 0)
    .map((c) => ({ ...c, fatia: despesas > 0 ? (c.total / despesas) * 100 : 0 }))
    .sort((a, b) => b.total - a.total)

  return {
    pessoas,
    rendimentos,
    despesas,
    recebido: soma('rendimentosRecebidos'),
    pago: soma('despesasPagas'),
    sobra: rendimentos - despesas,
    taxaPoupanca: rendimentos > 0 ? ((rendimentos - despesas) / rendimentos) * 100 : 0,
    fixas: soma('despesasFixas'),
    categorias,
    diasQueFaltam: diasAteFimDoMes(),
  }
}
