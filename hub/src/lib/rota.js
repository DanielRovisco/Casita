import { useSyncExternalStore } from 'react'

/**
 * Rotas por hash (#/orcamento). Funciona no GitHub Pages sem servidor,
 * o botão "voltar" do browser funciona, e cada app tem o seu endereço.
 */

const normalizar = (hash) => {
  const caminho = hash.replace(/^#/, '') || '/'
  return caminho.startsWith('/') ? caminho : `/${caminho}`
}

const subscrever = (aviso) => {
  window.addEventListener('hashchange', aviso)
  return () => window.removeEventListener('hashchange', aviso)
}

export const useRota = () =>
  useSyncExternalStore(
    subscrever,
    () => normalizar(window.location.hash),
    () => '/'
  )

/** Troca de rota sem deixar a rota inválida no histórico. */
export const substituirRota = (caminho) => {
  window.location.replace(`#${caminho}`)
}
