import { useSyncExternalStore } from 'react'
import { PESSOAS } from '../dados/pessoas.js'

/**
 * Quem está a usar este dispositivo. Fica guardado no próprio aparelho:
 * é só para saber como cumprimentar, não é uma conta.
 */

const CHAVE = 'ninho:quem'
const ouvintes = new Set()

function ler() {
  try {
    const valor = localStorage.getItem(CHAVE)
    return valor && PESSOAS[valor] ? valor : null
  } catch {
    return null
  }
}

let atual = ler()

const avisar = () => ouvintes.forEach((aviso) => aviso())

export function definirQuem(id) {
  if (!PESSOAS[id]) return
  atual = id
  try {
    localStorage.setItem(CHAVE, id)
  } catch {
    // modo privado: fica só em memória até fechar o separador
  }
  avisar()
}

// outro separador mudou a escolha
window.addEventListener('storage', (e) => {
  if (e.key === CHAVE) {
    atual = ler()
    avisar()
  }
})

const subscrever = (aviso) => {
  ouvintes.add(aviso)
  return () => ouvintes.delete(aviso)
}

export const useQuem = () => useSyncExternalStore(subscrever, () => atual, () => null)
