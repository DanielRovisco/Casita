import Capa from '../../componentes/Capa.jsx'
import EmSombra from '../../componentes/EmSombra.jsx'
import Icone from '../../componentes/Icone.jsx'
import Rodape from '../../componentes/Rodape.jsx'
import base from '../../nucleo/app-base.css?inline'
import especifico from './compras.css?inline'
import Compras from './Compras.jsx'

const atraso = (ms) => ({ '--atraso': `${ms}ms` })
const css = `${base}\n${especifico}`

/** A página das Compras dentro do Ninho: capa e título do hub, app por baixo. */
export default function PaginaCompras({ app }) {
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

        <div className="corpo-app revelar" style={atraso(520)}>
          <EmSombra css={css}>
            <Compras />
          </EmSombra>
        </div>

        <Rodape />
      </div>
    </>
  )
}
