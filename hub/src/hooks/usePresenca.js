import { useEffect, useState } from 'react'

/**
 * Mantém um elemento montado durante a animação de saída. Sem isto, ao
 * fechar, o elemento desaparecia de repente em vez de se desvanecer.
 */
export function usePresenca(aberto, ms = 240) {
  const [montado, setMontado] = useState(aberto)

  useEffect(() => {
    if (aberto) {
      setMontado(true)
      return undefined
    }
    const t = setTimeout(() => setMontado(false), ms)
    return () => clearTimeout(t)
  }, [aberto, ms])

  return aberto || montado
}
