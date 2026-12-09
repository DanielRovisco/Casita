import { carregarLocal, guardarLocal } from '../orcamento/sync/armazenamento.js'
import { achatar, estampar, reconstruir } from '../orcamento/sync/registos.js'

export const ID_DESPESA = 'compras-lista'
export const CATEGORIA = { id: 'supermercado', nome: 'Supermercado', cor: '#d95926' }

export const pessoaAtual = () => {
  try {
    return localStorage.getItem('ninho:quem') === 'camila' ? 'camila' : 'daniel'
  } catch {
    return 'daniel'
  }
}

/**
 * Põe (ou atualiza) no Orçamento da pessoa uma despesa "Compras" com o total
 * estimado da lista, na categoria Supermercado. É sempre a mesma despesa: voltar
 * a carregar substitui o valor em vez de somar outra. Fica por confirmar.
 */
export function porNoOrcamento(total, quem = pessoaAtual(), agora = Date.now()) {
  const valor = Math.round(Number(total) * 100) / 100
  if (!(valor > 0) || !['daniel', 'camila'].includes(quem)) return false

  const local = carregarLocal()
  const estado = reconstruir(local.registos)

  const categorias = estado.categorias.some((c) => c.id === CATEGORIA.id)
    ? estado.categorias
    : [...estado.categorias, CATEGORIA]

  const pessoa = estado[quem]
  const existente = pessoa.despesas.find((d) => d.id === ID_DESPESA)
  const despesas = existente
    ? pessoa.despesas.map((d) => (d.id === ID_DESPESA ? { ...d, valor, categoria: CATEGORIA.id } : d))
    : [
        ...pessoa.despesas,
        { id: ID_DESPESA, descricao: 'Compras (lista)', valor, categoria: CATEGORIA.id, confirmado: false, recorrente: false },
      ]

  const seguinte = { ...estado, categorias, [quem]: { ...pessoa, despesas } }
  guardarLocal({ aba: local.aba, registos: estampar(local.registos, achatar(seguinte), agora) })
  return true
}
