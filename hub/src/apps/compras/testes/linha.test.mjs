import assert from 'node:assert/strict'
import { normalizarLinha as n } from '../linha.js'

const casos = [
  ['leite meio gordo 6x', { nome: 'leite meio gordo', qtd: 6 }],
  ['6x leite meio gordo', { nome: 'leite meio gordo', qtd: 6 }],
  ['leite x6', { nome: 'leite', qtd: 6 }],
  ['azeite', { nome: 'azeite', qtd: 1 }],
  ['detergente loiça', { nome: 'detergente loiça', qtd: 1 }],
  ['2 kg arroz', { nome: '2kg arroz', qtd: 1 }],
  ['arroz 1,5 KG', { nome: 'arroz 1,5kg', qtd: 1 }],
  ['coca cola 33 cl 6un', { nome: 'coca cola 33cl', qtd: 6 }],
  ['3 iogurtes', { nome: 'iogurtes', qtd: 3 }],
  ['ovos 12', { nome: 'ovos', qtd: 12 }],
  ['  pão   de forma  ', { nome: 'pão de forma', qtd: 1 }],
  ['6', { nome: '6', qtd: 1 }],
  ['', { nome: '', qtd: 1 }],
  [undefined, { nome: '', qtd: 1 }],
  ['salmão fumado 200g', { nome: 'salmão fumado 200g', qtd: 1 }],
]
for (const [entrada, esperado] of casos) assert.deepEqual(n(entrada), esperado, `"${entrada}"`)
console.log('ok', casos.length, 'linhas normalizadas')
