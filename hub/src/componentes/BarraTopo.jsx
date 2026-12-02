import Aneis from './Aneis.jsx'
import Icone from './Icone.jsx'

/** Só aparece no telemóvel: a barra lateral passa a gaveta. */
export default function BarraTopo({ onMenu, onPesquisar }) {
  return (
    <div className="barra">
      <button className="barra__botao" type="button" onClick={onMenu} aria-label="Abrir menu">
        <Icone nome="menu" tamanho={22} />
      </button>

      <a className="barra__marca" href="#/">
        <Aneis tamanho={28} />
        <span>Ninho</span>
      </a>

      <button className="barra__botao" type="button" onClick={onPesquisar} aria-label="Pesquisar">
        <Icone nome="pesquisa" tamanho={21} />
      </button>
    </div>
  )
}
