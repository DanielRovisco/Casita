const CHAVE_ESPACOS = 'casita-espacos-vistos'

/** Um dispositivo que nunca sincronizou com este espaço adota o que lá está. */
export function jaViuEspaco(espaco) {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_ESPACOS) || '[]')
    return Array.isArray(lista) && lista.includes(espaco)
  } catch {
    return false
  }
}

export function marcarEspacoVisto(espaco) {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_ESPACOS) || '[]')
    const nova = Array.isArray(lista) ? lista : []
    if (!nova.includes(espaco)) nova.push(espaco)
    localStorage.setItem(CHAVE_ESPACOS, JSON.stringify(nova))
  } catch {
    // sem cache, o dispositivo volta a adotar o remoto na próxima ligação
  }
}
