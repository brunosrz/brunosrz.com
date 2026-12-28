# brunosrz.com

Monorepo dos sites de Bruno Soares (brunosrz), com Bun workspaces.

## Estrutura

- `apps/web` — portfólio pessoal, publicado em
  [www.brunosrz.com](https://www.brunosrz.com). Veja
  [`apps/web/README.md`](apps/web/README.md).
- `apps/blog` — [blog](https://blog.brunosrz.com) com posts em Markdown,
  séries e arquivo. Veja [como publicar](apps/blog/README.md).
- `packages/` — reservado para pacotes compartilhados futuros (UI/tema);
  cada app mantém suas próprias configurações. Veja
  [`packages/README.md`](packages/README.md).
- `utils/` — utilitários únicos do monorepo (ordenação das chaves de
  tradução, aquecimento do WASM do Paraglide); utilitário de um app só
  recebe o app como parâmetro (`--app web`, `warm-paraglide-wasm.mjs blog`).

## Requisitos

Use Bun 1.4.4, Node.js 24 ou compatível com o campo `engines`, Python e
SCons.

Instale as dependências na raiz; os workspaces resolvem todos os apps e
pacotes:

```sh
bun install
```

## Desenvolvimento

```sh
bun run dev:web    # portfólio, porta 3000
bun run dev:blog   # blog, porta 3001
```

## Qualidade

O GitHub Actions verifica o portfólio e o blog no Ubuntu. A Vercel faz o
build e o deploy de cada site. Para rodar as verificações locais dos dois
sites, use a raiz do monorepo:

```sh
bun run lint
bun run typecheck
bun run test
```

O Playwright inicia o Vite ao executar `bun run test:e2e` em `apps/web`
ou `apps/blog`. Para reproduzir o build localmente, use `bun run build`
na raiz.

Há um único `SConstruct` na raiz do monorepo orquestrando os dois apps.
Sem sufixo, o alvo roda em todos (`scons lint`, `scons typecheck`,
`scons tests`, `scons build`, `scons update`); com sufixo, roda em um app
só (`scons lint-web`, `scons build-blog`, ...). O deploy também sai da
raiz, um alvo por app e projeto Vercel: `scons deploy-web` (projeto
`brunosrz`, vínculo `.vercel/` na raiz, Root Directory `apps/web`) e
`scons deploy-blog` (projeto `blog-brunosrz-com`, vínculo em `apps/blog/`,
Root Directory `apps/blog`); `--prod` publica em produção. Instale os
hooks locais e execute as verificações antes de abrir um pull request:

```sh
pre-commit install
pre-commit run --all-files
```

## Contribuição

Use branches `feat/`, `fix/` ou `chore/`, mensagens Conventional Commits e
inclua evidências dos checks executados. Os pull requests passam por revisão
do CodeRabbit AI.

## Segurança

Nunca versione credenciais. Arquivos `.env` são ignorados pelo Git; use
exemplos sem valores reais quando uma configuração local for necessária.
Consulte [SECURITY.md](SECURITY.md) para reportar vulnerabilidades.
