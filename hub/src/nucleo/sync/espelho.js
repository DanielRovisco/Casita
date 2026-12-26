import { useCallback, useEffect, useRef, useState } from 'react'
import { chamar } from '../supabase.js'
import { carregarConfig } from './config.js'
import { fundir, iguais } from './fusao.js'

/**
 * O que o servidor ainda não tem (ou tem mais antigo). Os campos soltos de
 * origem (carimbo 0) nunca se enviam: são só valores de arranque da app. Um item
 * de uma lista que alguém mexeu vai completo, e os itens intocados nunca vão.
 */
export function paraEnviar(local, remoto) {
  const novos = {}
  const grupos = new Map() // item -> há algum campo com dados reais?
  const prefixo = (chave) => (chave.split('.').length >= 3 ? chave.slice(0, chave.lastIndexOf('.')) : null)

  for (const [chave, registo] of Object.entries(local)) {
    const g = prefixo(chave)
    if (g && registo.t > 0) grupos.set(g, true)
  }

  for (const [chave, registo] of Object.entries(local)) {
    const g = prefixo(chave)
    // um item mexido vai completo (com os campos de origem), senão chegava ao servidor sem existência nem nome
    const vai = registo.t > 0 || (g !== null && grupos.get(g) === true && Number.isFinite(registo.t))
    if (!vai) continue
    const l = remoto[chave]
    if (!l || registo.t > l.t || (registo.t === 0 && !l)) novos[chave] = registo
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
  const codigo = useRef(carregarConfig().codigo.trim()).current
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
