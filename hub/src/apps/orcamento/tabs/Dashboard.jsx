import { useMemo } from 'react'
import { COR_CARRO, COR_CASA, VERDE, VERMELHO } from '../estado.js'
import { formatarEuro, formatarPercentagem } from '../../../nucleo/formato.js'
import { carroFimDoMes, casaFimDoMes, nomeDoMes, patrimonioTotal, progresso, saldoCasa } from '../calculos.js'
import { mesesParaObjetivo, projecaoTotal, resumoMes } from '../projecoes.js'
import { useAgora } from '../useAgora.js'
import { Barra, LinhaCalculada } from '../../../nucleo/componentes.jsx'
import { BarraFeita, Evolucao, Repartido } from '../graficos.jsx'
import Donut from '../Donut.jsx'

const duracao = (meses) => {
  if (meses < 12) return `${meses} ${meses === 1 ? 'mês' : 'meses'}`
  const anos = Math.floor(meses / 12)
  const resto = meses % 12
  return `${anos} ${anos === 1 ? 'ano' : 'anos'}${resto ? ` e ${resto} ${resto === 1 ? 'mês' : 'meses'}` : ''}`
}

export default function Dashboard({ estado, onAbrirAba }) {
  const agora = useAgora()
  const { casa, carro } = estado
  const saldo = saldoCasa(casa, agora)
  const total = patrimonioTotal(estado, agora)

  const serie = useMemo(() => projecaoTotal(estado, 12, agora), [estado, agora])
  const daquiA12 = serie.at(-1).valor
  const mes = useMemo(() => resumoMes(estado), [estado])

  const pctCasa = progresso(saldo, casa.objetivo)
  const pctCarro = progresso(carro.valor, carro.objetivo)
  const faltam = mesesParaObjetivo(casa, agora)
  const maximoMes = Math.max(mes.rendimentos, mes.despesas, 1)

  return (
    <>
      <section className="cartao cartao--hero">
        <p className="cartao__etiqueta">Património</p>
        <div className="valor-grande">{formatarEuro(total)}</div>
        <p className="hero__delta">
          <span style={{ color: daquiA12 >= total ? VERDE : VERMELHO }}>
            {daquiA12 >= total ? '+' : '−'} {formatarEuro(Math.abs(daquiA12 - total))}
          </span>{' '}
          nos próximos 12 meses
        </p>

        <Evolucao pontos={serie} cor={COR_CASA} formatar={formatarEuro} titulo="Projeção do património nos próximos 12 meses" />

        <Repartido
          formatar={formatarEuro}
          partes={[
            { nome: 'Casa', valor: saldo, cor: COR_CASA },
            { nome: 'Carro', valor: carro.valor, cor: COR_CARRO },
          ]}
        />
        <p className="nota">Casa só com os juros certos; carro ao ritmo dos últimos 3 meses.</p>
      </section>

      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Este mês, os dois</h2>
          <span className="cartao__sub">
            {nomeDoMes(agora)} · {mes.diasQueFaltam === 1 ? 'falta 1 dia' : `faltam ${mes.diasQueFaltam} dias`}
          </span>
        </div>

        <BarraFeita rotulo="Entra" previsto={mes.rendimentos} feito={mes.recebido} cor={VERDE} formatar={formatarEuro} maximo={maximoMes} />
        <BarraFeita rotulo="Sai" previsto={mes.despesas} feito={mes.pago} cor={VERMELHO} formatar={formatarEuro} maximo={maximoMes} />

        <hr className="separador" />

        <div className="duo">
          <div>
            <p className="cartao__etiqueta">Sobra prevista</p>
            <div className="valor-medio" style={{ color: mes.sobra < 0 ? VERMELHO : 'var(--texto)' }}>
              {formatarEuro(mes.sobra)}
            </div>
          </div>
          <div>
            <p className="cartao__etiqueta">Poupança</p>
            <div className="valor-medio" style={{ color: mes.taxaPoupanca < 0 ? VERMELHO : 'var(--texto)' }}>
              {formatarPercentagem(mes.taxaPoupanca, 0)}
            </div>
          </div>
        </div>

        <hr className="separador" />
        {mes.pessoas.map((p) => (
          <button key={p.id} type="button" className="linha-pessoa" onClick={() => onAbrirAba(p.id)}>
            <span className="linha-pessoa__nome">{p.id === 'daniel' ? 'Daniel' : 'Camila'}</span>
            <span className="linha-pessoa__nota">
              {formatarEuro(p.rendimentos)} entra · {formatarEuro(p.despesas)} sai
            </span>
            <b style={{ color: p.sobra < 0 ? VERMELHO : 'var(--texto)' }}>{formatarEuro(p.sobra)}</b>
          </button>
        ))}
        <p className="nota">Fixo por mês, marcado com ↻: {formatarEuro(mes.fixas)}.</p>
      </section>

      {mes.categorias.length > 0 && (
        <section className="cartao">
          <div className="cartao__topo">
            <h2 className="cartao__titulo">Para onde vai</h2>
            <span className="cartao__sub">{formatarEuro(mes.despesas)}</span>
          </div>
          <div className="resumo">
            <Donut itens={mes.categorias} titulo="Despesas dos dois por categoria" />
            <ul className="resumo__lista">
              {mes.categorias.slice(0, 6).map((cat) => (
                <li className="resumo__linha" key={cat.id}>
                  <span className="categoria__ponto" style={{ background: cat.cor }} />
                  <span className="resumo__nome">{cat.nome}</span>
                  <span className="resumo__valor">{formatarEuro(cat.total)}</span>
                  <span className="resumo__fatia">{formatarPercentagem(cat.fatia, 0)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <button className="cartao cartao--botao" type="button" onClick={() => onAbrirAba('casa')}>
        <div className="cartao__topo">
          <h2 className="cartao__titulo">
            <span className="ponto" style={{ background: COR_CASA }} />
            Casa
          </h2>
          <span className="cartao__total" style={{ color: COR_CASA }}>
            {formatarEuro(saldo)}
          </span>
        </div>
        {pctCasa !== null && (
          <>
            <Barra percentagem={pctCasa} cor={COR_CASA} />
            <LinhaCalculada label={`Objetivo ${formatarEuro(casa.objetivo)}`} valor={formatarPercentagem(pctCasa, 1)} />
            {faltam !== null && <LinhaCalculada label="Só com juros chega em" valor={duracao(faltam)} />}
          </>
        )}
        <LinhaCalculada label="Estimativa fim do mês" valor={formatarEuro(casaFimDoMes(casa, agora))} cor={COR_CASA} />
        <LinhaCalculada label="Ganho no último mês" valor={formatarEuro(casa.ganhoMes)} cor={casa.ganhoMes < 0 ? VERMELHO : VERDE} />
      </button>

      <button className="cartao cartao--botao" type="button" onClick={() => onAbrirAba('carro')}>
        <div className="cartao__topo">
          <h2 className="cartao__titulo">
            <span className="ponto" style={{ background: COR_CARRO }} />
            Carro
          </h2>
          <span className="cartao__total" style={{ color: COR_CARRO }}>
            {formatarEuro(carro.valor)}
          </span>
        </div>
        {pctCarro !== null && (
          <>
            <Barra percentagem={pctCarro} cor={COR_CARRO} />
            <LinhaCalculada label={`Objetivo ${formatarEuro(carro.objetivo)}`} valor={formatarPercentagem(pctCarro, 1)} />
          </>
        )}
        <LinhaCalculada label="Estimativa fim do mês" valor={formatarEuro(carroFimDoMes(carro, agora))} cor={COR_CARRO} />
        <LinhaCalculada label="Ganho últimos 3 meses" valor={formatarEuro(carro.ganho3Meses)} cor={carro.ganho3Meses < 0 ? VERMELHO : VERDE} />
      </button>
    </>
  )
}
