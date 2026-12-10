import { useCallback, useEffect, useRef, useState } from 'react'
import { chamar } from '../supabase.js'
import { carregarConfig } from './config.js'
import { fundir, iguais } from './fusao.js'

/**
 * O que o servidor ainda não tem (ou tem mais antigo). Os campos de origem,
 * carimbados com 0, nunca se enviam: são só os valores de arranque da app, não
 * dados de quem a usa, e não podem passar por informação real.
 */
export function paraEnviar(local, remoto) {
  const novos = {}
  for (const [chave, registo] of Object.entries(local)) {
    if (!(registo.t > 0)) continue
    const l = remoto[chave]
    if (!l || registo.t > l.t) novos[chave] = registo
  }
  return novos
}

/** Parte um envio grande em pedaços (o servidor aceita até 5000 campos de cada vez). */
export function emPedacos(registos, tamanho = 1000) {
  const entradas = Object.entries(registos)
  const partes = []
  for (let i = 0; i < entradas.length; i += tamanho) partes.push(Object.fromEntries(entradas.slice(i, i + tamanho)))
  return partes
}

const ATRASO_ENVIO = 1500
const INTERVALO = 30000

/**
 * Espelha os registos de uma app no Supabase, em paralelo com a sincronização
 * existente: lê o que lá está, funde por campo e envia o que falta. Não apaga
 * nada de lado nenhum. Sem código (mínimo 8 caracteres) fica desligado.
 */
export function useEspelho({ registos, aplicarRemoto, dominio }) {
  const codigo = carregarConfig().codigo.trim()
  const ligado = codigo.length >= 8
  const [situacao, setSituacao] = useState(ligado ? 'a-ligar' : 'desligado')
  const ref = useRef(registos)
  ref.current = registos
  const aOcupar = useRef(false)

  const sincronizar = useCallback(async () => {
    if (!ligado || aOcupar.current) return
    aOcupar.current = true
    try {
      const remoto = await chamar('registos_obter', { p_codigo: codigo, p_dominio: dominio })
      const local = ref.current
      const fundido = fundir(local, remoto)
      if (!iguais(fundido, local)) aplicarRemoto(fundido)
      for (const parte of emPedacos(paraEnviar(fundido, remoto))) {
        await chamar('registos_enviar', { p_codigo: codigo, p_dominio: dominio, p_registos: parte })
      }
      setSituacao('sincronizado')
    } catch {
      setSituacao('erro')
    } finally {
      aOcupar.current = false
    }
  }, [codigo, dominio, ligado, aplicarRemoto])

  // ao abrir, a cada 30 s e ao voltar ao ecrã
  useEffect(() => {
    if (!ligado) return undefined
    sincronizar()
    const intervalo = setInterval(sincronizar, INTERVALO)
    const aoVoltar = () => document.visibilityState === 'visible' && sincronizar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [ligado, sincronizar])

  // depois de uma alteração local, envia pouco depois
  useEffect(() => {
    if (!ligado) return undefined
    const espera = setTimeout(sincronizar, ATRASO_ENVIO)
    return () => clearTimeout(espera)
  }, [registos, ligado, sincronizar])

  return { situacao, ligado }
}
