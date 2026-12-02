import Capa from '../componentes/Capa.jsx'
import Icone from '../componentes/Icone.jsx'
import Rodape from '../componentes/Rodape.jsx'

const atraso = (ms) => ({ '--atraso': `${ms}ms` })

/** Página de espera de uma app que ainda não existe. */
export default function AppEmBreve({ app }) {
  return (
    <>
      <Capa compacta migalhas={[{ t: 'Ninho', h: '#/' }, { t: app.nome }]} />

      <div className="miolo">
        <div className="emblema emblema--app revelar" style={atraso(200)}>
          <Icone nome={app.icone} tamanho={34} />
        </div>

        <h1 className="titulo titulo--app revelar revelar--suave" style={atraso(320)}>
          {app.nome}
        </h1>

        <p className="lema revelar" style={atraso(460)}>
          {app.resumo}
        </p>

        <div className="espera revelar" style={atraso(600)}>
          <span className="estado estado--solto">
            <i aria-hidden="true" />
            Em breve
          </span>
          <p>{app.detalhe}</p>
        </div>

        <a className="voltar revelar" style={atraso(720)} href="#/">
          <Icone nome="voltar" tamanho={17} />
          Voltar ao início
        </a>

        <Rodape />
      </div>
    </>
  )
}
