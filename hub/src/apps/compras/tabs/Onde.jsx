import { ValorEditavel } from '../../../nucleo/componentes.jsx'
import { formatarEuro } from '../../../nucleo/formato.js'
import { formatarSimples as formatarNumero } from '../formato.js'
import { KM_POR_MINUTO } from '../estado.js'

export default function Onde({ estado, alterar, analise }) {
  const { lojas, produtos, definicoes } = estado
  const nome = (id) => lojas.find((l) => l.id === id)?.nome ?? ''
  const produto = (id) => produtos.find((p) => p.id === id)
  const { melhor, base, maisPerto, poupanca, porLoja } = analise

  const definir = (chave) => (valor) =>
    alterar((s) => ({ ...s, definicoes: { ...s.definicoes, [chave]: valor } }))

  const mudarLoja = (id, campos) =>
    alterar((s) => ({ ...s, lojas: s.lojas.map((l) => (l.id === id ? { ...l, ...campos } : l)) }))

  const mudarMinutos = (id, minutos) => {
    const loja = lojas.find((l) => l.id === id)
    mudarLoja(id, loja.kmAuto ? { minutos, km: Math.round(minutos * KM_POR_MINUTO * 10) / 10 } : { minutos })
  }

  const semDados = !melhor || analise.itens === 0 || melhor.linhas.every((l) => l.semPreco)

  let veredito = null
  if (!semDados) {
    const so = melhor.lojas.length === 1 && melhor.lojas[0] === maisPerto?.id
    if (so || poupanca <= 0.005) veredito = { titulo: `Fica pelo ${nome(maisPerto?.id)}`, detalhe: 'Ir mais longe não compensa.' }
    else veredito = {
      titulo: melhor.lojas.length === 1 ? `Vale a pena ir ao ${nome(melhor.lojas[0])}` : `Vale a pena ir a ${melhor.lojas.map(nome).join(' e ')}`,
      detalhe: `Poupas ${formatarEuro(poupanca)} já contando as viagens.`,
    }
  }

  const porLojaMelhor = melhor
    ? melhor.lojas.map((id) => ({ id, linhas: melhor.linhas.filter((l) => l.lojaId === id) }))
    : []

  return (
    <>
      <section className="cartao">
        {semDados ? (
          <p className="vazio">Sem preços para comparar.</p>
        ) : (
          <>
            <p className="cartao__etiqueta">Melhor plano</p>
            <div className="valor-grande valor-grande--medio">{veredito.titulo}</div>
            <p className="nota">{veredito.detalhe}</p>
            <hr className="separador" />
            <div className="linha-dados"><span className="linha-dados__label">Produtos</span><span className="linha-dados__valor">{formatarEuro(melhor.produtos)}</span></div>
            <div className="linha-dados"><span className="linha-dados__label">Viagens</span><span className="linha-dados__valor">{formatarEuro(melhor.viagens)}</span></div>
            <div className="linha-dados"><span className="linha-dados__label">Total</span><span className="linha-dados__valor">{formatarEuro(melhor.total)}</span></div>
            {melhor.estimativas > 0 && (
              <p className="nota">{melhor.estimativas} produto{melhor.estimativas > 1 ? 's' : ''} sem preço nestas lojas, contado ao mais alto que se conhece.</p>
            )}
            {melhor.semPreco > 0 && (
              <p className="nota">{melhor.semPreco} produto{melhor.semPreco > 1 ? 's' : ''} sem preço em lado nenhum, fora da conta.</p>
            )}
          </>
        )}
      </section>

      {!semDados && porLojaMelhor.map(({ id, linhas }) => (
        <section className="cartao" key={id}>
          <div className="cartao__topo">
            <h2 className="cartao__titulo">{nome(id)}</h2>
            <span className="cartao__total">{formatarEuro(linhas.reduce((s, l) => s + l.total, 0))}</span>
          </div>
          <ul className="lista">
            {linhas.map((l) => (
              <li key={l.produtoId} className="linha-dados">
                <span className="linha-dados__label">{produto(l.produtoId)?.nome}</span>
                <span className="linha-dados__valor">{formatarEuro(l.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {!semDados && (
        <section className="cartao">
          <h2 className="cartao__titulo cartao__titulo--solo">Cada loja sozinha</h2>
          <ul className="lista">
            {porLoja.map(({ loja, plano, viagem, liquido }) => (
              <li key={loja.id} className="linha-dados linha-dados--dupla">
                <span className="linha-dados__label">
                  {loja.nome}
                  <span className="linha-dados__nota"> viagem {formatarEuro(viagem.total)}</span>
                </span>
                <span className="linha-dados__valor">
                  {formatarEuro(plano?.total ?? 0)}
                  {base && loja.id !== maisPerto?.id && Math.abs(liquido) >= 0.005 && (
                    <span className={`diferenca ${liquido > 0 ? 'diferenca--ganha' : 'diferenca--perde'}`}>
                      {liquido > 0 ? '−' : '+'}{formatarEuro(Math.abs(liquido))}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="cartao">
        <h2 className="cartao__titulo cartao__titulo--solo">Distâncias</h2>
        <ul className="lista">
          {lojas.map((l) => (
            <li key={l.id} className="linha linha--loja">
              <span>{l.nome}</span>
              <label className="mini">
                <ValorEditavel valor={l.minutos} formatar={formatarNumero} sufixo=" min" ariaLabel={`Minutos até ${l.nome}`} onChange={(v) => mudarMinutos(l.id, v)} />
              </label>
              <label className="mini">
                <ValorEditavel valor={l.km} formatar={formatarNumero} sufixo=" km" ariaLabel={`Quilómetros até ${l.nome}`} onChange={(v) => mudarLoja(l.id, { km: v, kmAuto: false })} />
              </label>
            </li>
          ))}
        </ul>
        <hr className="separador" />
        <div className="linha-dados"><span className="linha-dados__label">Consumo do carro</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.consumo} formatar={formatarNumero} sufixo=" L/100 km" ariaLabel="Consumo" onChange={definir('consumo')} /></span></div>
        <div className="linha-dados"><span className="linha-dados__label">Preço do gasóleo</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.precoGasoleo} formatar={formatarEuro} sufixo=" /L" ariaLabel="Preço do gasóleo" onChange={definir('precoGasoleo')} /></span></div>
        <div className="linha-dados"><span className="linha-dados__label">Valor da tua hora</span><span className="linha-dados__valor"><ValorEditavel valor={definicoes.valorHora} formatar={formatarEuro} sufixo=" /h" ariaLabel="Valor da hora" onChange={definir('valorHora')} /></span></div>
      </section>
    </>
  )
}
