# Blog de Bruno Soares

[blog.brunosrz.com](https://blog.brunosrz.com) usa TanStack Start, Vite e Nitro para renderizar as páginas no servidor. Paraglide localiza a interface em português e inglês. Cada texto permanece no idioma em que foi escrito.

## Publicar

Crie `apps/blog/content/posts/meu-texto.md` com um slug único, data e metadados. Enquanto prepara o texto, use `draft: true`. Apenas `draft: false` entra no catálogo público.

```md
---
title: "Meu texto"
description: "Resumo para a lista e a busca."
date: 2026-12-28
slug: "meu-texto"
language: "pt-BR"
draft: true
---

Primeiro parágrafo.
```

O post aparece em `/pt-BR/posts/meu-texto` quando publicado. A home lista os textos mais recentes e o arquivo agrupa por ano. A busca por título e resumo abre com Ctrl+K ou ⌘K. O leitor aceita títulos, parágrafos, ênfase, listas, citações, links e código em linha. HTML no Markdown é escapado.

A série [Naruto — What If](https://blog.brunosrz.com/pt-BR/naruto-what-if) mantém o índice em `content/naruto-what-if/index.md`. Cada capítulo precisa de um número inteiro positivo em `chapter`. O índice segue a ordem de leitura. O corpo dos capítulos fica no servidor até a abertura da publicação.

## Requisitos

Use Bun 1.4.4, Node.js 24 ou compatível com o campo `engines`, Python e SCons.

Instale as dependências na raiz:

```sh
bun install
```

## Desenvolvimento e qualidade

Inicie o servidor local:

```sh
bun run dev
```

Os comandos SCons ficam no único `SConstruct` da raiz do monorepo e
rodam de lá. Sem sufixo, o alvo roda nos dois apps; com `-blog`, só neste:

```sh
scons lint-blog
scons typecheck-blog
scons tests-blog
scons build-blog
scons deploy-blog              # preview
scons deploy-blog --prod       # produção; prod é uma opção, não um target
scons update
scons update --latest
```

`update` respeita os intervalos de versão dos `package.json` do workspace;
`update --latest` também pode atualizar versões principais. Revise
changelogs e incompatibilidades antes de integrar essas atualizações. O
deploy exige uma conta Vercel e o vínculo deste app ao projeto
`blog-brunosrz-com`.

O deploy pelo SCons usa o CLI global `vercel` encontrado no `PATH`. No
Windows, o SCons também procura os shims `vercel.cmd` e `vercel.exe`. Para
publicar, instale globalmente o CLI (por exemplo,
`npm install --global vercel`), autentique essa instalação e vincule o app
ao projeto uma vez, a partir de `apps/blog/`:

```sh
vercel --version
vercel login
vercel link
```

Antes de cada deploy, o SCons confirma a sessão com `vercel whoami` e
verifica se o `projectId` em `.vercel/project.json` corresponde ao projeto
`blog-brunosrz-com` no escopo autenticado. Depois, `scons deploy-blog` cria um
preview e `scons deploy-blog --prod` solicita um deploy de produção, no
domínio configurado no projeto Vercel (Root Directory `apps/blog`).
`prod` é uma opção, não um target SCons; use `--prod`, não
`scons deploy-blog prod`. Verifique o URL e os logs de build retornados
pelo CLI após cada deploy. `bun run deploy` neste app também passa pelo
SCons da raiz e executa os mesmos preflights.

## SEO e compartilhamento

O servidor gera [sitemap.xml](https://blog.brunosrz.com/sitemap.xml) e [rss.xml](https://blog.brunosrz.com/rss.xml) a partir do catálogo publicado. A home e o arquivo usam `hreflang` para português e inglês, com `x-default` apontando para inglês como no portfólio. A série, os capítulos e os posts mantêm o idioma do texto na URL canônica e nos cartões sociais, mesmo quando o leitor muda o idioma da interface.

O HTML inicial inclui Open Graph, cartões do X e JSON-LD. A home usa `Blog`, o arquivo e a série usam `CollectionPage` e cada publicação usa `BlogPosting`. O autor tem o mesmo identificador do portfólio. O domínio canônico é `https://blog.brunosrz.com`, inclusive nas prévias da Vercel. Se ele mudar, revise `src/lib/seo.ts`, `public/robots.txt` e os cartões.

Os cartões combinam o banner da vila em `public/village.jpg` com a marca e o texto de cada idioma. Para regenerar os JPEGs de 1200 × 630 px após editar os SVGs, execute em `apps/blog` com librsvg, FFmpeg e a fonte Liberation Sans instalados.

```sh
for locale in pt-BR en
do
  rsvg-convert "public/social-card-$locale.svg" |
    ffmpeg -loglevel error -y -i pipe:0 -frames:v 1 -q:v 3 -pix_fmt yuvj420p "public/social-card-$locale.jpg"
done
```

Confira o texto e o enquadramento nas duas versões. Os testes verificam o limite de 300 KB por cartão, as dimensões, as URLs e os metadados renderizados.

## Verificações

Instale os hooks locais e execute as verificações antes de abrir um pull request:

```sh
pre-commit install
pre-commit run --all-files
```

O Playwright inicia o servidor de desenvolvimento e verifica o HTML renderizado pelo servidor no Chromium. Instale o navegador uma vez e rode os testes na pasta deste site:

```sh
bunx playwright install chromium
bun run test:e2e
```

A CI executa os hooks, lint, tipagem e testes no Ubuntu. A Vercel faz o build e o deploy do site.

## Contribuição

Cada etapa da [issue guarda-chuva #1](https://github.com/brunosrz/brunosrz.com/issues/1) tem sua própria issue e seu pull request. Use branches `feat/`, `fix/` ou `chore/`, mensagens Conventional Commits e inclua evidências dos checks executados. Os pull requests passam por revisão do CodeRabbit AI.

## Segurança

Nunca versione credenciais. Arquivos `.env` são ignorados pelo Git; use exemplos sem valores reais quando uma configuração local for necessária. Consulte [SECURITY.md](SECURITY.md) para reportar vulnerabilidades.
