import Aneis from '../componentes/Aneis.jsx'
import CartaoApp from '../componentes/CartaoApp.jsx'
import Capa from '../componentes/Capa.jsx'
import Icone from '../componentes/Icone.jsx'
import Rodape from '../componentes/Rodape.jsx'
import { APPS } from '../dados/apps.js'
import { OUTRA, PESSOAS } from '../dados/pessoas.js'
import { useAgora } from '../hooks/useAgora.js'
import { formatarData, formatarHora, saudacao } from '../lib/texto.js'

const atraso = (ms) => ({ '--atraso': `${ms}ms` })

export default function Inicio({ quem, onTrocar }) {
  const agora = useAgora()
  const pessoa = quem ? PESSOAS[quem] : null
  const outra = quem ? PESSOAS[OUTRA[quem]] : null

  return (
    <>
      <Capa migalhas={[{ t: 'Ninho', h: '#/' }, { t: 'Início' }]} />

      <div className="miolo">
        <div className="emblema revelar" style={atraso(240)}>
          <Aneis tamanho={48} />
        </div>

        <h1 className="titulo">
          <span className="titulo__linha revelar revelar--suave" style={atraso(360)}>
            {saudacao(agora)}
            {pessoa ? ',' : '.'}
          </span>
          {pessoa && (
            <span className="titulo__linha revelar revelar--suave" style={atraso(500)}>
              <em key={quem} className="titulo__nome">
                {pessoa.nome}
              </em>
              <span className="titulo__ponto">.</span>
            </span>
          )}
        </h1>

        <p className="lema revelar" style={atraso(680)}>
          As nossas coisas, num só sítio.
        </p>

        <dl className="props revelar" style={atraso(800)}>
          <div className="props__linha">
            <dt>
              <Icone nome="calendario" tamanho={16} />
              Hoje
            </dt>
            <dd>{formatarData(agora)}</dd>
          </div>
          <div className="props__linha">
            <dt>
              <Icone nome="relogio" tamanho={16} />
              Hora
            </dt>
            <dd className="tnum">{formatarHora(agora)}</dd>
          </div>
          {pessoa && (
            <div className="props__linha">
              <dt>
                <Icone nome="pessoa" tamanho={16} />A usar como
              </dt>
              <dd>
                <button
                  className="chip-quem"
                  type="button"
                  onClick={onTrocar}
                  aria-label={`A usar como ${pessoa.nome}. Trocar para ${outra.nome}`}
                >
                  <span className="avatar avatar--p" aria-hidden="true">
                    {pessoa.inicial}
                  </span>
                  {pessoa.nome}
                  <Icone nome="trocar" tamanho={15} />
                </button>
              </dd>
            </div>
          )}
        </dl>

        <section className="apps" aria-labelledby="apps-titulo">
          <div className="apps__cabeca revelar" style={atraso(900)}>
            <h2 id="apps-titulo">Apps</h2>
            <span className="apps__conta tnum">{APPS.length}</span>
            <span className="apps__regra" aria-hidden="true" />
          </div>

          <div className="apps__grelha">
            {APPS.map((app, i) => (
              <CartaoApp key={app.id} app={app} indice={i} />
            ))}

            <div
              className="vazio revelar"
              style={atraso(980 + APPS.length * 110)}
              role="note"
            >
              <Icone nome="mais" tamanho={20} />
              <p className="vazio__titulo">A próxima app</p>
              <p className="vazio__texto">O que construirmos a seguir fica aqui.</p>
            </div>
          </div>
        </section>

        <Rodape />
      </div>
    </>
  )
}
