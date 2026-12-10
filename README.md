# Ninho

O hub do Daniel e da Camila. Uma página inicial onde moram as apps que construímos para nós.

Publicado em GitHub Pages: o site que se vê é o conteúdo da raiz deste repositório (`index.html` + `assets/`), gerado a partir de `hub/`.

## Estrutura

```
hub/                       o código-fonte (React + Vite)
  src/
    dados/apps.js          as apps do Ninho — é aqui que se junta uma nova
    dados/pessoas.js       quem somos
    paginas/               Início e página de espera de uma app
    componentes/           capa, barra lateral, pesquisa (⌘K), EmSombra…
    nucleo/                o que as apps partilham: sincronização, fusão campo a campo, painel, base visual
    apps/orcamento/        o Orçamento
    apps/compras/          as Compras: lista, preços, onde comprar, gasóleo
    estilos/               tokens.css tem as cores; movimento.css todas as animações
index.html, assets/        o site já construído (não se edita à mão)
```

## Trabalhar

```bash
cd hub
npm install
npm run dev        # servidor local com recarga automática
npm test           # fusão campo a campo, ids da sincronização, contas das Compras
npm run deploy     # constrói e atualiza o site na raiz do repositório
```

Depois do `deploy`, é só fazer commit e push para o `main`; o GitHub Pages atualiza em cerca de um minuto.

## Juntar uma app

1. Acrescentar uma entrada em `hub/src/dados/apps.js`. Aparece sozinha na página inicial, na barra lateral e na pesquisa. Com `estado: 'em-breve'` mostra uma página de espera.
2. Quando a app existir, criar a pasta em `hub/src/apps/<nome>/`, passar o estado a `'ativa'` e acrescentar `carregar: () => import('../apps/<nome>/Pagina.jsx')`. A app só se descarrega quando alguém a abre.
3. Mostrar a app dentro de `<EmSombra css={css}>` (ver o `Pagina.jsx` do Orçamento): fica com o CSS isolado, sem colidir com as classes do Ninho, e herda as cores e as fontes pelas variáveis.

## Orçamento

Casa, carro e o orçamento de cada um. Guarda no aparelho e, se se ligar a sincronização, na nuvem (Firestore), cifrado com um código que só existe nos aparelhos. As alterações juntam-se campo a campo, por isso duas pessoas a mexer ao mesmo tempo não se apagam uma à outra.

## Compras

Lista partilhada, preços por produto e por loja, e a conta de se compensa ir mais longe (combustível e, se quiseres, o teu tempo). Tudo se guarda no aparelho e, com a sincronização ligada, na nuvem, num espaço próprio das Compras (o mesmo código que no Orçamento dá outro documento).

- Os preços escrevem-se à mão, com a data. Nenhuma das três lojas permite ler preços de forma automática: o Continente bloqueia pedidos automáticos, o Auchan proíbe-os no `robots.txt` e o E.Leclerc não mostra preços online.
- A aba Preços tem um botão "Ver" que abre a pesquisa da loja para o produto (Continente e Auchan; os modelos de endereço estão em `apps/compras/estado.js`).
- Os quilómetros de cada loja começam em minutos × 0,6 e podem ser corrigidos; o consumo parte de 5,5 L/100 km.
- Gasóleo: preços oficiais da DGEG, lidos pelo navegador (E.Leclerc, Moeve, BP), com cache de 6 horas. A distância calcula-se no aparelho a partir das coordenadas de casa; não se envia nada sobre ti.

## Compras inteligentes (Supabase)

A aba Lista das Compras fala com um projeto Supabase (`supabase/`): escreves "leite meio gordo 6x", o texto normaliza-se, procuram-se candidatos no catálogo do Auchan e mostra-se o mais barato por unidade (€/L, €/kg, €/un) e a alternativa seguinte, com promoção e a data do preço. As abas Manual, Preços e Onde comprar continuam a servir para lojas sem fonte automática.

- **Acesso:** sem contas. O código de sincronização (mínimo 8 caracteres) identifica o casal; as tabelas estão fechadas (RLS) e só se lhes chega pelas funções `lista_*`, que exigem o código. A chave do site é a "publishable", pública por definição.
- **Recolha de preços:** a função `atualizar-precos` lê as páginas de produto do Auchan (preço e EAN vêm nos dados estruturados). Todos os dias às 06:00 UTC atualiza só os produtos vigiados (os que aparecem na lista); ao domingo reindexa o catálogo pelo sitemap. Um pedido a cada 1,5 s, com `User-Agent` identificável, só em páginas que o `robots.txt` permite.
- **Risco:** ler páginas de lojas pode ir contra os termos de uso. Está documentado e assumido; se uma loja pedir para parar, desliga-se o adaptador. Uma falha nunca parte a app: o preço antigo continua visível, marcado como "por confirmar".
- **Migrações:** `supabase/migrations/`, por ordem. O segredo que autoriza o agendamento nasce no Vault da base de dados e nunca sai de lá.
- **Acrescentar uma loja:** um módulo como `supabase/functions/atualizar-precos/auchan.js` (`lerSitemap`, `analisarProduto`, `buscarPagina`), com testes em `supabase/testes/`, e ligá-lo em `index.ts`.
- **Lojas:** Auchan e Lidl. O Lidl só tem cerca de 280 produtos online e os preços podem não ser os da loja física; o Pingo Doce não mostra preços em páginas de produto; o Continente bloqueia pedidos automáticos. Sem fonte, ficam de fora.
- **Otimizador:** compara "tudo numa loja" com dividir, contando a viagem de cada loja e um custo mínimo por loja a mais (3 € por omissão), para não sugerir deslocações por poupanças pequenas. Compara ao mesmo tamanho de referência (o do mais barato por unidade). Itens sem opção numa loja contam ao preço mais alto conhecido e ficam assinalados.
- **Recorrentes:** cada compra fica no histórico (`purchase_history`); o que se repete e já está na hora (a partir de 80% do intervalo habitual, com pelo menos 2 compras) aparece em "Já deve estar a acabar".
- **Preço-alvo:** em cada item, "Avisar abaixo de X €". Quando o mais barato desce até lá, o item e um cartão no topo avisam. O aviso é dentro da app: não há notificações no telemóvel.
- **Orçamento:** "Pôr X € no Orçamento" cria no orçamento de quem está a usar (Daniel ou Camila) uma despesa "Compras (lista)" na categoria Supermercado, por confirmar. Carregar outra vez atualiza o valor em vez de somar.
- **Falta:** IA no matching (precisa de uma chave), notificações, tempo real entre telemóveis, limite de tentativas no código.

## Pergunta ao Ninho (assistente)

O botão redondo, em baixo à direita de qualquer página, abre uma conversa. A pergunta vai para a função `pergunta` (Supabase), que usa a API da Anthropic com **ferramentas fixas**: o modelo só escolhe a ferramenta e os parâmetros, e os números saem de funções SQL (`gastos`, `estado_orcamento`, `lista_compras`, `melhor_preco`). Cada resposta traz a fonte (ferramenta, âmbito, nº de registos).

- **Dados:** o Orçamento passa a espelhar-se no Supabase (tabela `registos`, o mesmo formato campo a campo da sincronização), em paralelo com o Firestore, que continua igual. O espelho só envia o que alguém alterou, nunca os valores de exemplo. Atenção: no Supabase estes dados ficam legíveis pelo servidor (precisam de o estar para o assistente os calcular), ao contrário do Firestore, que é cifrado no aparelho.
- **Permissões:** o código partilhado não distingue pessoas, por isso "meu / dela" **não é garantido pela base de dados**. A regra aplica-se nas ferramentas: só existem os âmbitos `eu` e `conjunto`, a identidade vem do servidor e não do texto da pergunta, e o âmbito "ela" é recusado antes de chegar à base de dados. Quem tiver o código pode, fora do assistente, ver tudo.
- **Limites:** 40 perguntas por dia por pessoa (`PERGUNTAS_POR_DIA`). Se a IA ou uma ferramenta falhar, a resposta é uma mensagem clara, nunca uma resposta inventada.
- **Ligar:** em Supabase, *Edge Functions → Secrets*, define `ANTHROPIC_API_KEY`. O modelo vem de `PERGUNTA_MODELO` (por omissão `claude-haiku-5-5`). Sem chave, a função responde "ainda não está ligado".
- **Acrescentar uma ferramenta:** um esquema em `supabase/functions/pergunta/ferramentas.js` (e a sua validação em `prepararChamada`), uma função SQL `ferramenta_*` só para `service_role`, e casos em `supabase/avaliacao/perguntas.json`.
- **Avaliação:** `node supabase/avaliacao/avaliar.mjs` valida os 30 casos e a recusa do outro titular. Com `--modelo CODIGO` corre as perguntas contra a função real (precisa da chave e de uma casa de teste com os dados descritos nos casos). Os casos de segurança são eliminatórios.
- **Limitações:** o Orçamento só guarda o mês corrente, por isso "este ano" não tem resposta. Não há agenda, contas a pagar nem documentos (Fase 2). A resposta não vem em streaming.

## Notas

- As rotas usam `#` (`#/orcamento`) para funcionarem no GitHub Pages sem servidor.
- Quem está a usar o aparelho (Daniel ou Camila) serve só para saber como cumprimentar. Não é uma conta. Na primeira vez em cada aparelho há uma intro ("Olá, eu sou…") onde se escolhe o nome; fica guardado e não volta a perguntar. Cada um tem também um link pessoal que dispensa a intro, mesmo num aparelho novo ou com os dados limpos:
  - Daniel: `https://danielrovisco.github.io/Casita/?quem=daniel`
  - Camila: `https://danielrovisco.github.io/Casita/?quem=camila`

  O link manda sobre o que estiver guardado no aparelho. Sem link, o aparelho lembra-se da última escolha.
