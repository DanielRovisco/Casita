const dataLonga = new Intl.DateTimeFormat('pt-PT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const dataCurta = new Intl.DateTimeFormat('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' })

const hora = new Intl.DateTimeFormat('pt-PT', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const maiuscula = (texto) => texto.charAt(0).toLocaleUpperCase('pt-PT') + texto.slice(1)

export const formatarData = (data) => maiuscula(dataLonga.format(data))
export const formatarDataCurta = (data) => dataCurta.format(data).replace(/\./g, '')
export const formatarHora = (data) => hora.format(data)

export function saudacao(data) {
  const h = data.getHours()
  if (h >= 6 && h < 13) return 'Bom dia'
  if (h >= 13 && h < 20) return 'Boa tarde'
  return 'Boa noite'
}

/** Para pesquisar sem se preocupar com acentos nem maiúsculas. */
export const semAcentos = (texto) =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
