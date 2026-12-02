import { useSyncExternalStore } from 'react'
import { ehPessoa } from '../dados/pessoas.js'

/**
 * Quem está a usar este dispositivo. É só para saber como cumprimentar,
 * não é uma conta nem uma palavra-passe.
 *
 * Há duas fontes, por esta ordem:
 *  1. o link pessoal  (…/Casita/?quem=camila) — manda sempre, e sobrevive a
 *     aparelhos novos, a dados limpos e ao ecrã principal do iPhone, que
 *     tem armazenamento separado do Safari;
 *  2. o que ficou guardado no aparelho.
 */

const CHAVE = 'ninho:quem'
const PARAM = 'quem'
const ouvintes = new Set()

function lerGuardado() {
  try {
    const valor = localStorage.getItem(CHAVE)
    return ehPessoa(valor) ? valor : null
  } catch {
    return null
  }
}

function lerDoEndereco() {
  try {
    const valor = new URLSearchParams(window.location.search).get(PARAM)?.toLowerCase()
    return ehPessoa(valor) ? valor : null
  } catch {
    return null
  }
}

function guardar(id) {
  try {
    localStorage.setItem(CHAVE, id)
  } catch {
    // modo privado ou armazenamento limpo: o link pessoal continua a identificar
  }
}

/** Se o endereço traz o link pessoal, mantém-no certo ao trocar de pessoa. */
function acertarEndereco(id) {
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has(PARAM)) return
    url.searchParams.set(PARAM, id)
    window.history.replaceState(window.history.state, '', url)
  } catch {
    // sem history: o endereço fica como estava
  }
}

const ouvintesAvisar = () => ouvintes.forEach((aviso) => aviso())

let atual = lerDoEndereco() ?? lerGuardado()
if (atual) guardar(atual)

export function definirQuem(id) {
  if (!ehPessoa(id)) return
  atual = id
  guardar(id)
  acertarEndereco(id)
  ouvintesAvisar()
}

// outro separador mudou a escolha
window.addEventListener('storage', (e) => {
  if (e.key === CHAVE) {
    atual = lerGuardado() ?? atual
    ouvintesAvisar()
  }
})

const subscrever = (aviso) => {
  ouvintes.add(aviso)
  return () => ouvintes.delete(aviso)
}

export const useQuem = () => useSyncExternalStore(subscrever, () => atual, () => null)
