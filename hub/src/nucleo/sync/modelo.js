import { EXISTE, ORDEM, estampar, fundir } from './fusao.js'

/**
 * Constrói o modelo de registos de uma app a partir da descrição do seu estado.
 *
 *   simples:  { 'definicoes.consumo': 'numero', 'casa.lat': 'numero' }
 *             campos soltos, cada um guardado por si (ganha o mais recente)
 *   colecoes: { produtos: { nome: 'texto', qtd: 'numero', comprado: 'bool' } }
 *             listas de itens com id próprio: cada campo de cada item é um registo,
 *             e apagar um item é marcá-lo como inexistente (nunca fazê-lo desaparecer)
 *   inicial:  o estado de arranque, incluindo os itens que nascem de origem
 *
 * Tipos de campo: 'texto', 'numero', 'bool'. Os ids dos itens não podem conter '.'
 * (é o separador das chaves).
 *
 * O estado de arranque carimba-se com o instante 0, por isso qualquer alteração
 * feita por uma pessoa vence sempre os valores de origem, e um aparelho que ainda
 * não sincronizou nunca apaga o trabalho de outro.
 */

const OMISSAO = { numero: 0, texto: '', bool: false }

function converter(valor, tipo) {
  if (valor === undefined || valor === null) return OMISSAO[tipo]
  if (tipo === 'numero') {
    const n = Number(valor)
    return Number.isFinite(n) ? n : 0
  }
  if (tipo === 'bool') return Boolean(valor)
  return String(valor)
}

const ler = (objeto, caminho) => caminho.split('.').reduce((o, k) => o?.[k], objeto)

function escrever(objeto, caminho, valor) {
  const chaves = caminho.split('.')
  let o = objeto
  for (const chave of chaves.slice(0, -1)) o = o[chave] ??= {}
  o[chaves[chaves.length - 1]] = valor
}

const clonar = (valor) => JSON.parse(JSON.stringify(valor))

export function criarModelo({ simples, colecoes, inicial }) {
  /** Estado da interface -> mapa plano de valores. */
  function achatar(estado) {
    const valores = {}

    for (const [caminho, tipo] of Object.entries(simples)) {
      valores[caminho] = converter(ler(estado, caminho), tipo)
    }

    for (const [nome, campos] of Object.entries(colecoes)) {
      ;(estado[nome] ?? []).forEach((item, indice) => {
        const base = `${nome}.${item.id}`
        valores[`${base}.${EXISTE}`] = true
        valores[`${base}.${ORDEM}`] = indice
        for (const [campo, tipo] of Object.entries(campos)) {
          valores[`${base}.${campo}`] = converter(item[campo], tipo)
        }
      })
    }

    return valores
  }

  /** Registos -> estado da interface. */
  function reconstruir(registos) {
    const estado = clonar(inicial)
    for (const nome of Object.keys(colecoes)) estado[nome] = []

    for (const [caminho, tipo] of Object.entries(simples)) {
      const registo = registos[caminho]
      if (registo) escrever(estado, caminho, converter(registo.v, tipo))
    }

    const porColecao = Object.fromEntries(Object.keys(colecoes).map((nome) => [nome, new Map()]))

    for (const [chave, registo] of Object.entries(registos)) {
      const ponto = chave.indexOf('.')
      if (ponto < 0) continue
      const nome = chave.slice(0, ponto)
      if (!porColecao[nome]) continue

      const resto = chave.slice(ponto + 1).split('.')
      if (resto.length !== 2) continue
      const [id, campo] = resto

      const itens = porColecao[nome]
      if (!itens.has(id)) itens.set(id, {})
      itens.get(id)[campo] = registo.v
    }

    for (const [nome, campos] of Object.entries(colecoes)) {
      const lista = []
      for (const [id, valores] of porColecao[nome]) {
        if (valores[EXISTE] !== true) continue
        const item = { id, ordem: Number(valores[ORDEM]) || 0 }
        for (const [campo, tipo] of Object.entries(campos)) {
          item[campo] = converter(valores[campo], tipo)
        }
        lista.push(item)
      }
      lista.sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id))
      estado[nome] = lista.map(({ ordem, ...item }) => item)
    }

    return estado
  }

  /** Aplica um estado novo aos registos, carimbando só o que mudou. */
  const aplicar = (registos, estado, agora) => estampar(registos, achatar(estado), agora)

  const registosIniciais = () => estampar({}, achatar(inicial), 0)

  return { achatar, reconstruir, aplicar, registosIniciais, estampar, fundir }
}
