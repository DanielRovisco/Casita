import { ABAS, carregarEstado } from '../estado.js'
import { achatar, estampar } from './registos.js'

const CHAVE = 'casita-v3'

/** Cache local: arranque instantâneo e funcionamento sem rede. */
export function carregarLocal() {
  try {
    const guardado = localStorage.getItem(CHAVE)
    if (guardado) {
      const d = JSON.parse(guardado)
      if (d && typeof d.registos === 'object' && d.registos) {
        return {
          aba: ABAS.some((a) => a.id === d.aba) ? d.aba : 'dashboard',
          registos: sanearRegistos(d.registos),
        }
      }
    }
  } catch {
    // dados corrompidos — cai para a migração
  }

  // Migração das versões anteriores, que guardavam o estado inteiro num bloco.
  const antigo = carregarEstado()
  return {
    aba: antigo.aba,
    registos: estampar({}, achatar(antigo), antigo.atualizado || 0),
  }
}

export function guardarLocal({ aba, registos }) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ aba, registos }))
  } catch {
    // localStorage indisponível — segue sem cache
  }
}

function sanearRegistos(registos) {
  const limpos = {}
  for (const [chave, registo] of Object.entries(registos)) {
    if (!registo || typeof registo !== 'object') continue
    const t = Number(registo.t)
    limpos[chave] = { v: registo.v, t: Number.isFinite(t) ? t : 0 }
  }
  return limpos
}
