import Aneis from '../componentes/Aneis.jsx'
import CartaoApp from '../componentes/CartaoApp.jsx'
import Capa from '../componentes/Capa.jsx'
import Icone from '../componentes/Icone.jsx'
import Rodape from '../componentes/Rodape.jsx'
import { APPS } from '../dados/apps.js'
import { PESSOAS } from '../dados/pessoas.js'
import { useAgora } from '../hooks/useAgora.js'
import { formatarDataCurta, formatarHora, saudacao } from '../lib/texto.js'

const atraso = (ms) => ({ '--atraso': `${ms}ms` })

export default function Inicio({ quem }) {
  const agora = useAgora()
  const pessoa = quem ? PESSOAS[quem] : null

  return (
    <div className="inicio">
      <div className="canto-hora revelar" style={atraso(1000)} aria-label="Data e hora">
        <span>{formatarDataCurta(agora)}</span>
        <span className="canto-hora__sep" aria-hidden="true">·</span>
        <span className="tnum">{formatarHora(agora)}</span>
      </div>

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
              style={atraso(900 + APPS.length * 90)}
              role="note"
            >
              <Icone nome="mais" tamanho={20} />
              <p className="vazio__titulo">A próxima app</p>
            </div>
          </div>
        </section>

        <Rodape />
      </div>
    </div>
  )
}
