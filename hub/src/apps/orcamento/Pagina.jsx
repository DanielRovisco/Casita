import Capa from '../../componentes/Capa.jsx'
import EmSombra from '../../componentes/EmSombra.jsx'
import Icone from '../../componentes/Icone.jsx'
import Rodape from '../../componentes/Rodape.jsx'
import base from '../../nucleo/app-base.css?inline'
import especifico from './orcamento.css?inline'
import Orcamento from './Orcamento.jsx'

const css = `${base}\n${especifico}`

const atraso = (ms) => ({ '--atraso': `${ms}ms` })

/** A página do Orçamento dentro do Ninho: capa e título do hub, app por baixo. */
export default function PaginaOrcamento({ app }) {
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
            <Orcamento />
          </EmSombra>
        </div>

        <Rodape />
      </div>
    </>
  )
}
