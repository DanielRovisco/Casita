import { useCallback, useEffect, useMemo, useState } from 'react'
import { ValorEditavel } from '../../../nucleo/componentes.jsx'
import { formatarEuro } from '../../../nucleo/formato.js'
import { formatarSimples as formatarNumero } from '../formato.js'
import { MARCAS, buscarPostos, guardarCache, lerCache, ordenarPostos } from '../combustivel.js'

const temCasa = (c) => Math.abs(c.lat) > 0.001 || Math.abs(c.lon) > 0.001

const lerCoordenadas = (texto) => {
  const m = String(texto).match(/(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)/)
  if (!m) return null
  const lat = Number(m[1].replace(',', '.'))
  const lon = Number(m[2].replace(',', '.'))
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

const hora = (t) => new Date(t).toLocaleString('pt-PT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export default function Gasoleo({ estado, alterar }) {
  const { casa, definicoes } = estado
  const [postos, setPostos] = useState(() => lerCache()?.postos ?? [])
  const [quando, setQuando] = useState(() => lerCache()?.t ?? 0)
  const [situacao, setSituacao] = useState('parado')
  const [colado, setColado] = useState('')
  const [erroLocal, setErroLocal] = useState('')

  const atualizar = useCallback(async () => {
    setSituacao('a-carregar')
    try {
      const todos = (await Promise.all(MARCAS.map((m) => buscarPostos(m.id)))).flat()
      setPostos(todos)
      setQuando(Date.now())
      guardarCache(todos)
      setSituacao('parado')
    } catch {
      setSituacao('erro')
    }
  }, [])

  useEffect(() => {
    if (!lerCache()) atualizar()
  }, [atualizar])

  const definir = (chave) => (valor) =>
    alterar((s) => ({ ...s, definicoes: { ...s.definicoes, [chave]: valor } }))

  const definirCasa = (c) => alterar((s) => ({ ...s, casa: c }))

  const usarPosicao = () => {
    setErroLocal('')
    if (!navigator.geolocation) return setErroLocal('Este aparelho não dá a posição.')
    navigator.geolocation.getCurrentPosition(
      (p) => definirCasa({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => setErroLocal('Sem permissão para a posição.'),
      { timeout: 10000, maximumAge: 600000 }
    )
  }

  const colar = () => {
    const c = lerCoordenadas(colado)
    if (!c) return setErroLocal('Escreve assim: 41.15, -8.61')
    setErroLocal('')
    definirCasa(c)
    setColado('')
  }

  const ranking = useMemo(
    () =>
      temCasa(casa)
        ? ordenarPostos(postos, casa, { litros: definicoes.litros, consumo: definicoes.consumo, precoRef: definicoes.precoGasoleo }, definicoes.raio || Infinity)
        : [],
    [postos, casa, definicoes]
  )

  const maisPerto = ranking.length ? [...ranking].sort((a, b) => a.km - b.km)[0] : null
  const melhor = ranking[0]
  const poupa = melhor && maisPerto ? maisPerto.total - melhor.total : 0

  return (
    <>
      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Onde atestar</h2>
          <button className="btn-secundario" type="button" onClick={atualizar} disabled={situacao === 'a-carregar'}>
            {situacao === 'a-carregar' ? 'A ler…' : 'Atualizar'}
          </button>
        </div>

        {situacao === 'erro' && <p className="erro">Não consegui ler os preços.</p>}

        {!temCasa(casa) ? (
          <>
            <p className="vazio">Diz onde moras para contar a distância.</p>
            <button className="btn-principal" type="button" onClick={usarPosicao}>Usar a minha posição</button>
          </>
        ) : melhor ? (
          <>
            <div className="valor-grande valor-grande--medio">{melhor.posto.nome}</div>
            <p className="nota">
              {formatarEuro(melhor.posto.preco)} /L · {formatarNumero(melhor.km)} km
              {poupa > 0.05 ? ` · poupas ${formatarEuro(poupa)} face ao mais perto` : ''}
            </p>
          </>
        ) : (
          <p className="vazio">{situacao === 'a-carregar' ? 'A ler os preços…' : 'Nenhum posto neste raio.'}</p>
        )}
      </section>

      {ranking.length > 0 && (
        <section className="cartao">
          <h2 className="cartao__titulo cartao__titulo--solo">Por custo total</h2>
          <ul className="lista">
            {ranking.slice(0, 8).map(({ posto, km, total }, i) => (
              <li key={posto.id} className="linha-dados linha-dados--dupla">
                <span className="linha-dados__label">
                  {posto.nome}
                  <span className="linha-dados__nota"> {formatarEuro(posto.preco)}/L · {formatarNumero(km)} km</span>
                </span>
                <span className={`linha-dados__valor${i === 0 ? ' valor--destaque' : ''}`}>{formatarEuro(total)}</span>
              </li>
            ))}
          </ul>
          {quando > 0 && <p className="nota">Preços da DGEG, lidos {hora(quando)}.</p>}
        </section>
      )}

      <section className="cartao">
        <h2 className="cartao__titulo cartao__titulo--solo">Contas</h2>
        <div className="linha-dados"><span className="linha-dados__label">Litros a pôr</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.litros} formatar={formatarNumero} sufixo=" L" ariaLabel="Litros" onChange={definir('litros')} /></span></div>
        <div className="linha-dados"><span className="linha-dados__label">Raio</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.raio} formatar={formatarNumero} sufixo=" km" ariaLabel="Raio" onChange={definir('raio')} /></span></div>
        <div className="linha-dados"><span className="linha-dados__label">Consumo</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.consumo} formatar={formatarNumero} sufixo=" L/100 km" ariaLabel="Consumo" onChange={definir('consumo')} /></span></div>
        <div className="linha-dados"><span className="linha-dados__label">Preço de referência</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.precoGasoleo} formatar={formatarEuro} sufixo=" /L" ariaLabel="Preço de referência" onChange={definir('precoGasoleo')} /></span></div>
        {melhor && (
          <button className="btn-texto" type="button" onClick={() => definir('precoGasoleo')(melhor.posto.preco)}>
            Usar {formatarEuro(melhor.posto.preco)}
          </button>
        )}
        <hr className="separador" />
        <div className="linha-dados"><span className="linha-dados__label">Casa</span><span className="linha-dados__valor">{temCasa(casa) ? `${casa.lat.toFixed(3)}, ${casa.lon.toFixed(3)}` : '—'}</span></div>
        <div className="casa-campos">
          <input className="campo" aria-label="Coordenadas de casa" placeholder="41.15, -8.61" value={colado} onChange={(e) => setColado(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && colar()} />
          <button className="btn-secundario" type="button" onClick={colar}>Guardar</button>
          <button className="btn-secundario" type="button" onClick={usarPosicao}>Aqui</button>
        </div>
        {erroLocal && <p className="erro">{erroLocal}</p>}
      </section>
    </>
  )
}
