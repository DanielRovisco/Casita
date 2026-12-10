/**
 * As ferramentas que o modelo pode pedir. Cada uma tem o esquema dos parâmetros
 * (o modelo só escolhe e preenche) e corre como função SQL: os números nunca são
 * calculados pelo modelo.
 */
export const AMBITOS = ['eu', 'conjunto']

export const FERRAMENTAS = [
  {
    name: 'gastos',
    description:
      'Total de despesas do Orçamento do mês corrente (não há histórico anual). ambito "eu" = só de quem pergunta; "conjunto" = soma dos dois. Opcionalmente filtra por categoria e só confirmadas.',
    input_schema: {
      type: 'object',
      properties: {
        ambito: { type: 'string', enum: AMBITOS },
        categoria: { type: 'string', description: 'Nome da categoria, ex.: "Restaurantes", "Lazer"' },
        so_confirmados: { type: 'boolean', description: 'true para contar só o que já foi pago' },
      },
      required: ['ambito'],
      additionalProperties: false,
    },
  },
  {
    name: 'estado_orcamento',
    description: 'Rendimentos, despesas, o que sobra e o que já está confirmado no mês corrente.',
    input_schema: {
      type: 'object',
      properties: { ambito: { type: 'string', enum: AMBITOS } },
      required: ['ambito'],
      additionalProperties: false,
    },
  },
  {
    name: 'lista_compras',
    description: 'O que falta comprar na lista partilhada, com a opção mais barata por loja de cada item.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'melhor_preco',
    description: 'Onde um produto está mais barato (por preço por unidade), por loja.',
    input_schema: {
      type: 'object',
      properties: { item: { type: 'string', description: 'Produto, ex.: "leite meio gordo"' } },
      required: ['item'],
      additionalProperties: false,
    },
  },
]

const texto = (v, max) => (typeof v === 'string' && v.trim().length > 0 && v.length <= max ? v.trim() : null)

/** Valida o que o modelo pediu e devolve { funcao, argumentos } ou { erro }. */
export function prepararChamada(nome, entrada, { codigo, quem }) {
  const e = entrada && typeof entrada === 'object' ? entrada : {}
  switch (nome) {
    case 'gastos': {
      if (!AMBITOS.includes(e.ambito)) return { erro: 'ambito_invalido' }
      const categoria = e.categoria == null ? null : texto(e.categoria, 60)
      if (e.categoria != null && categoria === null) return { erro: 'categoria_invalida' }
      return {
        funcao: 'ferramenta_gastos',
        argumentos: { p_codigo: codigo, p_quem: quem, p_ambito: e.ambito, p_categoria: categoria, p_so_confirmados: e.so_confirmados === true },
      }
    }
    case 'estado_orcamento':
      if (!AMBITOS.includes(e.ambito)) return { erro: 'ambito_invalido' }
      return { funcao: 'ferramenta_estado_orcamento', argumentos: { p_codigo: codigo, p_quem: quem, p_ambito: e.ambito } }
    case 'lista_compras':
      return { funcao: 'lista_comparar', argumentos: { p_codigo: codigo } }
    case 'melhor_preco': {
      const item = texto(e.item, 100)
      return item ? { funcao: 'ferramenta_melhor_preco', argumentos: { p_item: item } } : { erro: 'item_invalido' }
    }
    default:
      return { erro: 'ferramenta_desconhecida' }
  }
}
