/** Preços oficiais dos combustíveis (DGEG), lidos diretamente do navegador. */

export const API = 'https://precoscombustiveis.dgeg.gov.pt/api/PrecoComb'
export const GASOLEO_SIMPLES = 2101
export const MARCAS = [
  { id: 40, nome: 'E.Leclerc' },
  { id: 72, nome: 'Moeve' },
  { id: 11, nome: 'BP' },
]
const CACHE = 'ninho:compras:gasoleo'
const VALIDADE_MS = 6 * 60 * 60 * 1000

export const parsePreco = (texto) => {
  const n = Number(String(texto ?? '').replace(/[^\d,.]/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Distância em linha reta entre dois pontos (km). */
export function haversine(a, b) {
  const rad = (g) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Normaliza a resposta da DGEG: só o que a interface usa. */
export function normalizarPostos(resposta) {
  const lista = resposta?.resultado ?? []
  return lista
    .map((p) => ({
      id: p.Id,
      nome: p.Nome,
      marca: p.Marca,
      preco: parsePreco(p.Preco),
      lat: Number(p.Latitude),
      lon: Number(p.Longitude),
      morada: [p.Morada, p.Localidade].filter(Boolean).join(', '),
      atualizado: p.DataAtualizacao ?? null,
    }))
    .filter((p) => p.preco > 0 && Number.isFinite(p.lat) && Number.isFinite(p.lon))
}

export async function buscarPostos(marcaId, fetcher = fetch) {
  const url = `${API}/PesquisarPostos?idsTiposComb=${GASOLEO_SIMPLES}&idMarca=${marcaId}&idTipoPosto=&idDistrito=&idsMunicipios=&qtdPorPagina=500&pagina=1`
  const r = await fetcher(url)
  if (!r.ok) throw new Error(`DGEG ${r.status}`)
  return normalizarPostos(await r.json())
}

/** Custo de encher o depósito neste posto, incluindo o desvio para lá chegar. */
export function custoDeEncher(posto, casa, { litros, consumo, precoRef, fatorEstrada = 1.3 }) {
  const km = haversine(casa, posto) * fatorEstrada
  const combustivel = litros * posto.preco
  const desvio = 2 * km * (consumo / 100) * precoRef
  return { km, combustivel, desvio, total: combustivel + desvio }
}

export function ordenarPostos(postos, casa, params, raio = Infinity) {
  return postos
    .map((p) => ({ posto: p, ...custoDeEncher(p, casa, params) }))
    .filter((x) => x.km <= raio)
    .sort((a, b) => a.total - b.total)
}

export const lerCache = (agora = Date.now()) => {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE))
    return c && agora - c.t < VALIDADE_MS ? c : null
  } catch {
    return null
  }
}
export const guardarCache = (postos, agora = Date.now()) => {
  try {
    localStorage.setItem(CACHE, JSON.stringify({ t: agora, postos }))
  } catch {}
}
