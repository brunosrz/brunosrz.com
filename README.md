# brunosrz.com

Monorepo dos sites de Bruno Soares (brunosrz), com Bun workspaces.

## Estrutura

- `apps/web` — portfólio pessoal, publicado em
  [www.brunosrz.com](https://www.brunosrz.com). Veja
  [`apps/web/README.md`](apps/web/README.md).
- `apps/blog` — blog e documentação, em construção. Começou como cópia de
  `apps/web` e será diferenciado nos próximos passos.
- `packages/config` — configurações compartilhadas entre os apps
  (`@brunosrz/config`).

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

Na raiz, os comandos rodam nos dois apps:

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

Cada app também mantém seus comandos SCons próprios (`scons lint`,
`scons typecheck`, `scons tests`, `scons build`, `scons deploy`) executados
dentro da pasta do app. Instale os hooks locais e execute as verificações
antes de abrir um pull request:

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
