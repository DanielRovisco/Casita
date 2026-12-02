# Ninho

O hub do Daniel e da Camila. Uma página inicial onde, com o tempo, vão morar as apps que construirmos para nós.

Publicado em GitHub Pages: o site que se vê é o conteúdo da raiz deste repositório (`index.html` + `assets/`), gerado a partir de `hub/`.

## Estrutura

```
hub/                  o código-fonte (React + Vite)
  src/
    dados/apps.js     as apps do Ninho — é aqui que se junta uma nova
    dados/pessoas.js  quem somos
    paginas/          Início e página de espera de uma app
    componentes/      capa, barra lateral, pesquisa (⌘K), cartões…
    estilos/          tokens.css tem as cores; movimento.css todas as animações
index.html, assets/   o site já construído (não se edita à mão)
```

## Trabalhar

```bash
cd hub
npm install
npm run dev        # servidor local com recarga automática
npm run deploy     # constrói e atualiza o site na raiz do repositório
```

Depois do `deploy`, é só fazer commit e push para o `main`; o GitHub Pages atualiza em cerca de um minuto.

## Juntar uma app

1. Acrescentar uma entrada em `hub/src/dados/apps.js`. Aparece sozinha na página inicial, na barra lateral e na pesquisa.
2. Quando a app existir, criar a página em `hub/src/paginas/` e ligá-la em `App.jsx`.

## Notas

- As rotas usam `#` (`#/orcamento`) para funcionarem no GitHub Pages sem servidor.
- Quem está a usar o aparelho (Daniel ou Camila) serve só para saber como cumprimentar. Não é uma conta. Na primeira vez em cada aparelho há uma intro ("Olá, eu sou…") onde se escolhe o nome; fica guardado e não volta a perguntar. Cada um tem também um link pessoal que dispensa a intro, mesmo num aparelho novo ou com os dados limpos:
  - Daniel: `https://danielrovisco.github.io/Casita/?quem=daniel`
  - Camila: `https://danielrovisco.github.io/Casita/?quem=camila`

  O link manda sobre o que estiver guardado no aparelho. Sem link, o aparelho lembra-se da última escolha.
- A versão anterior (o orçamento mensal com sincronização) está no histórico do git, no commit `ba0d4ae`. Para a recuperar: `git checkout ba0d4ae`.
