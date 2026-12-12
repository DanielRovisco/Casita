import { COR_CARRO, VERDE, VERMELHO } from '../estado.js'
import { formatarEuro, formatarNumero, formatarPercentagem } from '../../../nucleo/formato.js'
import { carroFimDoMes, diasAteFimDoMes, progresso } from '../calculos.js'
import { useMemo } from 'react'
import { useAgora } from '../useAgora.js'
import { projecaoCarro } from '../projecoes.js'
import { Evolucao } from '../graficos.jsx'
import { Barra, LinhaCalculada, LinhaEditavel, ValorEditavel } from '../../../nucleo/componentes.jsx'

export default function Carro({ dados, onChange }) {
  const agora = useAgora()
  const atualizar = (alteracoes) => onChange({ ...dados, ...alteracoes })
  const pct = progresso(dados.valor, dados.objetivo)
  const falta = dados.objetivo - dados.valor
  const corGanho = dados.ganho3Meses < 0 ? VERMELHO : VERDE
  const fator = 1 + dados.retorno / 100
  const diasQueFaltam = diasAteFimDoMes(agora)
  const serie = useMemo(() => projecaoCarro(dados, 12, agora), [dados, agora])

  return (
    <>
      <section className="cartao">
        <p className="cartao__etiqueta">Carro · investimento</p>
        <div className="valor-grande" style={{ color: COR_CARRO }}>
          <ValorEditavel
            valor={dados.valor}
            onChange={(valor) => atualizar({ valor })}
            formatar={formatarEuro}
            ariaLabel="Valor da carteira do carro"
          />
        </div>

        <hr className="separador" />

        <LinhaCalculada
          label="Estimativa fim do mês"
          nota={diasQueFaltam === 1 ? 'falta 1 dia' : `faltam ${diasQueFaltam} dias`}
          valor={formatarEuro(carroFimDoMes(dados, agora))}
          cor={COR_CARRO}
        />

        {pct !== null && (
          <>
            <hr className="separador" />
            <div className="linha-dados">
              <span className="linha-dados__label">Objetivo</span>
              <span className="linha-dados__valor">
                <ValorEditavel
                  valor={dados.objetivo}
                  onChange={(objetivo) => atualizar({ objetivo })}
                  formatar={formatarEuro}
                  ariaLabel="Objetivo do carro"
                />
              </span>
            </div>
            <Barra percentagem={pct} cor={COR_CARRO} />
            <div className="linha-dados">
              <span className="linha-dados__label">{falta > 0 ? 'Falta' : 'Excedente'}</span>
              <span
                className="linha-dados__valor"
                style={{ color: falta > 0 ? 'var(--texto)' : VERDE }}
              >
                {formatarEuro(Math.abs(falta))} · {formatarPercentagem(pct, 1)}
              </span>
            </div>
          </>
        )}

        {pct === null && (
          <>
            <hr className="separador" />
            <LinhaEditavel
              label="Objetivo (0 = sem objetivo)"
              valor={dados.objetivo}
              onChange={(objetivo) => atualizar({ objetivo })}
              formatar={formatarEuro}
            />
          </>
        )}
      </section>

      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Próximo ano</h2>
          <span className="cartao__sub">ao ritmo de agora</span>
        </div>
        <Evolucao pontos={serie} cor={COR_CARRO} meta={dados.objetivo} formatar={formatarEuro} titulo="Projeção do carro nos próximos 12 meses" />
      </section>

      <section className="cartao">
        <div className="cartao__topo">
          <h2 className="cartao__titulo">Rendibilidade</h2>
          <span className="cartao__total" style={{ color: dados.retorno < 0 ? VERMELHO : VERDE }}>
            {dados.retorno >= 0 ? '↗' : '↘'} {formatarPercentagem(dados.retorno, 1)}
          </span>
        </div>

        <LinhaEditavel
          label="Taxa de retorno"
          valor={dados.retorno}
          onChange={(retorno) => atualizar({ retorno })}
          formatar={formatarNumero}
          sufixo="%"
          cor={dados.retorno < 0 ? VERMELHO : VERDE}
        />
        <LinhaEditavel
          label="Ganho últimos 3 meses"
          valor={dados.ganho3Meses}
          onChange={(ganho3Meses) => atualizar({ ganho3Meses })}
          formatar={formatarEuro}
          cor={corGanho}
        />

        <hr className="separador" />

        <LinhaCalculada
          label="Média mensal"
          nota="últimos 3 meses"
          valor={formatarEuro(dados.ganho3Meses / 3)}
          cor={corGanho}
        />
        <LinhaCalculada
          label="Capital investido"
          nota="estimado"
          valor={fator > 0 ? formatarEuro(dados.valor / fator) : '—'}
        />
      </section>
    </>
  )
}
