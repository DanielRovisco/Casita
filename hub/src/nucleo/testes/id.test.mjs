// O identificador do documento na nuvem NUNCA pode mudar para o Orçamento: se mudasse,
// os dados que já lá estão deixavam de aparecer. Estes valores foram calculados com o
// código de antes da extração do núcleo e ficam aqui fixados.
import { idDoEspaco } from '../sync/cripto.js'

let falhas = 0
const ok = (nome, cond, extra = '') => { console.log((cond ? '  ok   ' : '  FALHA ') + nome + (cond ? '' : '  -> ' + extra)); if (!cond) falhas++ }

const dourados = {
  'palavra-passe-teste': 'ef2bf892d8286710ae4790e916c3ce46',
  casita: 'e740793b87128e21fc2e547cd1151185',
  'Outro Código com acentos ç ã': 'e927ca2d0a085e2b3f9251e1a8772713',
}

for (const [codigo, esperado] of Object.entries(dourados)) {
  ok(`Orçamento: "${codigo}" continua a dar ${esperado.slice(0, 8)}…`, (await idDoEspaco(codigo)) === esperado)
  ok(`  e o domínio 'espaco' explícito dá o mesmo`, (await idDoEspaco(codigo, 'espaco')) === esperado)
}

const compras = await idDoEspaco('palavra-passe-teste', 'compras')
ok('Compras usa um documento diferente do Orçamento, com o mesmo código', compras !== dourados['palavra-passe-teste'], compras)
ok('o id das Compras tem o mesmo formato (e + 31 hex)', /^e[0-9a-f]{31}$/.test(compras), compras)
ok('o id das Compras é estável', compras === (await idDoEspaco('palavra-passe-teste', 'compras')))
ok('o código não aparece no id', !compras.includes('palavra'))

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTODOS OS TESTES PASSARAM')
process.exit(falhas ? 1 : 0)
