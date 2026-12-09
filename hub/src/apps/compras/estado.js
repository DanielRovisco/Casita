import { criarModelo } from '../../nucleo/sync/modelo.js'
import { sanearRegistos } from '../../nucleo/sync/fusao.js'

export const DOMINIO = 'compras'
const CHAVE = 'ninho:compras:v1'

export const ABAS = [
  { id: 'inteligente', nome: 'Lista' },
  { id: 'lista', nome: 'Manual' },
  { id: 'precos', nome: 'Preços' },
  { id: 'onde', nome: 'Onde comprar' },
  { id: 'gasoleo', nome: 'Gasóleo' },
]

/** Quilómetros por minuto de caminho, até haver uma distância medida. */
export const KM_POR_MINUTO = 0.6

export const INICIAL = {
  definicoes: { consumo: 5.5, valorHora: 0, precoGasoleo: 1.85, litros: 40, raio: 30 },
  casa: { lat: 0, lon: 0 },
  produtos: [],
  lojas: [
    { id: 'continente', nome: 'Continente', minutos: 15, km: 9, kmAuto: true, url: 'https://www.continente.pt/pesquisa/?q={q}' },
    { id: 'leclerc', nome: 'E.Leclerc', minutos: 15, km: 9, kmAuto: true, url: '' },
    { id: 'auchan', nome: 'Auchan', minutos: 30, km: 18, kmAuto: true, url: 'https://www.auchan.pt/pt/pesquisa?q={q}' },
  ],
  precos: [],
}

export const modelo = criarModelo({
  simples: {
    'definicoes.consumo': 'numero',
    'definicoes.valorHora': 'numero',
    'definicoes.precoGasoleo': 'numero',
    'definicoes.litros': 'numero',
    'definicoes.raio': 'numero',
    'casa.lat': 'numero',
    'casa.lon': 'numero',
  },
  colecoes: {
    produtos: { nome: 'texto', qtd: 'numero', comprado: 'bool' },
    lojas: { nome: 'texto', minutos: 'numero', km: 'numero', kmAuto: 'bool', url: 'texto' },
    precos: { produtoId: 'texto', lojaId: 'texto', valor: 'numero', data: 'texto' },
  },
  inicial: INICIAL,
})

export function carregarLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE))
    if (d && typeof d.registos === 'object' && d.registos) {
      return {
        aba: ABAS.some((a) => a.id === d.aba) ? d.aba : 'inteligente',
        registos: sanearRegistos(d.registos),
      }
    }
  } catch {
    // dados corrompidos: recomeça do que nasce de origem
  }
  return { aba: 'inteligente', registos: modelo.registosIniciais() }
}

export function guardarLocal(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados))
  } catch {
    // sem armazenamento: segue sem cache
  }
}

export const hoje = () => new Date().toISOString().slice(0, 10)

export const idSeguro = (id) => String(id).replace(/[.~]/g, '_')
