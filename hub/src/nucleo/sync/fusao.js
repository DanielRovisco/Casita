/**
 * A parte do modelo de registos que não depende de nenhuma app.
 *
 * O estado sincronizado guarda-se como registos independentes: uma entrada
 * por campo, cada uma com o instante em que foi escrita. Ao juntar dois
 * dispositivos ganha o mais recente CAMPO A CAMPO — duas pessoas a mexer ao
 * mesmo tempo em coisas diferentes não se pisam.
 *
 * Cada app define os seus campos e coleções (ver o registos.js de cada uma);
 * aqui está só o que é igual para todas: carimbar o que mudou e fundir.
 */

/** Marca de existência de cada item: apagar é escrever false, nunca desaparecer. */
export const EXISTE = '@existe'
export const ORDEM = '@ordem'

export const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Carimba nos registos só os campos que mudaram. Um item removido não
 * desaparece: fica marcado como inexistente, senão outro dispositivo
 * que ainda o tivesse voltava a ressuscitá-lo na fusão seguinte.
 */
export function estampar(registos, valores, agora) {
  const novos = { ...registos }

  for (const [chave, valor] of Object.entries(valores)) {
    if (!novos[chave] || !iguais(novos[chave].v, valor)) {
      novos[chave] = { v: valor, t: agora }
    }
  }

  for (const [chave, registo] of Object.entries(registos)) {
    if (chave.endsWith(`.${EXISTE}`) && registo.v === true && !(chave in valores)) {
      novos[chave] = { v: false, t: agora }
    }
  }

  return novos
}

/** Junta dois conjuntos de registos: por campo, vence o carimbo maior. */
export function fundir(a, b) {
  const resultado = { ...a }

  for (const [chave, registo] of Object.entries(b)) {
    const atual = resultado[chave]
    if (!atual || registo.t > atual.t) {
      resultado[chave] = registo
    } else if (registo.t === atual.t && !iguais(registo.v, atual.v)) {
      // Empate exato: escolhe-se sempre o mesmo lado para os dispositivos convergirem.
      const x = JSON.stringify(atual.v)
      const y = JSON.stringify(registo.v)
      if (y > x) resultado[chave] = registo
    }
  }

  return resultado
}

/** Dados lidos do aparelho podem estar corrompidos: só se aceita o que tem forma de registo. */
export function sanearRegistos(registos) {
  const limpos = {}
  for (const [chave, registo] of Object.entries(registos ?? {})) {
    if (!registo || typeof registo !== 'object') continue
    const t = Number(registo.t)
    limpos[chave] = { v: registo.v, t: Number.isFinite(t) ? t : 0 }
  }
  return limpos
}
