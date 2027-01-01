---
title: "CI/CD e release-please"
description: "CI, CD, matrix, GitHub Actions e release-please, com prompt."
date: "2026-12-31T12:20:00-03:00"
draft: false
slug: "cicd-release-please"
language: "pt-BR"
category: "postagens"
banner: ""
tags: [ci, cd, github-actions, release-please, amigos]
---

# CI/CD e release-please

Tem uma frase que todo programador já falou: "na minha máquina funciona". O CI existe pra aposentar essa frase.

CI é integração contínua, CD é entrega contínua. Um cuida do desenvolvimento, o outro de publicar, em workflows do GitHub Actions. O CI começa rodando o pre-commit de novo, porque hook só roda se estiver instalado, e no GitHub ninguém escapa.

Depois, compilar de verdade em sistema de verdade, com matrix desdobrando o workflow por sistema operacional em paralelo. Quebrou só no Mac? Você descobre pelo CI, sem ter Mac. Docker repete o mesmo ambiente; CI mostra o erro onde ele mora.

Passou, o artefato já existe e o CD publica onde mandar: Releases, Pages, Vercel, Cloudflare, VPS, AWS, npm, PyPI, crates.io, com chaves nos environments do GitHub.

O release-please mantém um PR de release com changelog e versão automáticos, único autorizado a disparar a publicação. Deu certo, tag e release; deu errado, nada é publicado.

## Prompt pra mandar pra IA

Monte o CI/CD no GitHub Actions: CI em pull request e push com pre-commit, lint, testes e build real, matrix se buildar pra mais de um sistema; CD publicando onde eu indicar, só de PR aprovado; release-please único a acionar o CD. Mostre antes de ativar e confira a primeira execução comigo.
