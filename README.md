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
    apps/orcamento/        o Orçamento (com o seu próprio CSS, cálculos e sincronização)
    estilos/               tokens.css tem as cores; movimento.css todas as animações
index.html, assets/        o site já construído (não se edita à mão)
```

## Trabalhar

```bash
cd hub
npm install
npm run dev        # servidor local com recarga automática
npm test           # testes da fusão campo a campo do Orçamento
npm run deploy     # constrói e atualiza o site na raiz do repositório
```

Depois do `deploy`, é só fazer commit e push para o `main`; o GitHub Pages atualiza em cerca de um minuto.

## Juntar uma app

1. Acrescentar uma entrada em `hub/src/dados/apps.js`. Aparece sozinha na página inicial, na barra lateral e na pesquisa. Com `estado: 'em-breve'` mostra uma página de espera.
2. Quando a app existir, criar a pasta em `hub/src/apps/<nome>/`, passar o estado a `'ativa'` e acrescentar `carregar: () => import('../apps/<nome>/Pagina.jsx')`. A app só se descarrega quando alguém a abre.
3. Mostrar a app dentro de `<EmSombra css={css}>` (ver o `Pagina.jsx` do Orçamento): fica com o CSS isolado, sem colidir com as classes do Ninho, e herda as cores e as fontes pelas variáveis.

## Orçamento

Casa, carro e o orçamento de cada um. Guarda no aparelho e, se se ligar a sincronização, na nuvem (Firestore), cifrado com um código que só existe nos aparelhos. As alterações juntam-se campo a campo, por isso duas pessoas a mexer ao mesmo tempo não se apagam uma à outra.

## Notas

- As rotas usam `#` (`#/orcamento`) para funcionarem no GitHub Pages sem servidor.
- Quem está a usar o aparelho (Daniel ou Camila) serve só para saber como cumprimentar. Não é uma conta. Na primeira vez em cada aparelho há uma intro ("Olá, eu sou…") onde se escolhe o nome; fica guardado e não volta a perguntar. Cada um tem também um link pessoal que dispensa a intro, mesmo num aparelho novo ou com os dados limpos:
  - Daniel: `https://danielrovisco.github.io/Casita/?quem=daniel`
  - Camila: `https://danielrovisco.github.io/Casita/?quem=camila`

  O link manda sobre o que estiver guardado no aparelho. Sem link, o aparelho lembra-se da última escolha.
