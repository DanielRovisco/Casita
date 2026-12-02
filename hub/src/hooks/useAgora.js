import { useEffect, useState } from 'react'

/**
 * A hora atual, a andar ao minuto. O relógio acerta no segundo em que o
 * minuto vira, e volta a acertar quando o separador volta a ficar visível
 * (os browsers suspendem temporizadores em segundo plano).
 */
export function useAgora() {
  const [agora, setAgora] = useState(() => new Date())

  useEffect(() => {
    let temporizador

    const marcar = () => {
      const t = new Date()
      setAgora(t)
      const ate = 60000 - (t.getSeconds() * 1000 + t.getMilliseconds()) + 30
      temporizador = setTimeout(marcar, ate)
    }

    const aoVoltar = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(temporizador)
        marcar()
      }
    }

    marcar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      clearTimeout(temporizador)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [])

  return agora
}
