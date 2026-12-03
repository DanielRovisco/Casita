/**
 * As apps do Ninho. Para juntar uma nova, acrescenta uma entrada aqui:
 * aparece sozinha na página inicial, na barra lateral e na pesquisa.
 *
 * estado: 'em-breve' mostra a página de espera. Quando a app existir, passa
 * a 'ativa' e ganha um `carregar` que importa a sua página — só se descarrega
 * quando alguém a abre, para a página inicial continuar leve.
 */
export const APPS = [
  {
    id: 'orcamento',
    nome: 'Orçamento',
    resumo: 'O mês de cada um, a casa e o carro.',
    icone: 'carteira',
    arte: 'arcos',
    estado: 'ativa',
    carregar: () => import('../apps/orcamento/Pagina.jsx'),
  },
  {
    id: 'compras',
    nome: 'Compras',
    resumo: 'A lista, onde sai mais barato e se compensa a viagem.',
    icone: 'carrinho',
    arte: 'linhas',
    estado: 'ativa',
    carregar: () => import('../apps/compras/Pagina.jsx'),
  },
]
