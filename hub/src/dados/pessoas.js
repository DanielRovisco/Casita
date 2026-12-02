export const PESSOAS = {
  daniel: { id: 'daniel', nome: 'Daniel', inicial: 'D' },
  camila: { id: 'camila', nome: 'Camila', inicial: 'C' },
}

export const OUTRA = { daniel: 'camila', camila: 'daniel' }

/**
 * Só aceita quem está mesmo definido acima. Um simples PESSOAS[valor] deixava
 * passar "constructor" ou "__proto__", que todos os objetos herdam, e uma
 * ligação mal escrita deixava o site em branco.
 */
export const ehPessoa = (id) =>
  typeof id === 'string' && Object.prototype.hasOwnProperty.call(PESSOAS, id)
