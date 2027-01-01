---
title: "Pre-commit: resolver antes de continuar"
description: "Pre-commit, hooks, lint, formatador, build e prompt de instalação."
date: "2026-12-31T12:10:00-03:00"
draft: false
slug: "pre-commit-resolver-antes-de-continuar"
language: "pt-BR"
category: "postagens"
banner: ""
tags: [pre-commit, hooks, lint, python, amigos]
---

# Pre-commit: resolver antes de continuar

Pre-commit é um utilitário em Python. Instala o Python, instala o pre-commit globalmente, e em cada projeto roda pre-commit install pra instalar o hook. Hook é gancho, H-O-O-K, não o Hulk da Marvel. Funciona até no celular, pelo Termux, e a própria IA instala pra você se pedir.

Toda vez que a IA for fazer um commit, um checkpoint igual nos jogos, primeiro roda o que está no pre-commit. Você decide o que roda: lint procurando erro e coisa fora do padrão, formatador deixando o código legível, build do projeto resolvendo erro antes do commit. Quebrou, o erro estoura pra IA e ela só continua quando resolver. Não é opcional.

Hook próprio pra regra sua: tradução em vários idiomas com chaves em ordem alfabética e acusação de chave faltando, forçando a IA a completar todos os idiomas.

## Prompt pra mandar pra IA

Verifique se o Python está instalado e a versão. Se não estiver, verifique pyenv ou uv. Eu instalo assim: primeiro pyenv, com pyenv o uv, com uv os utilitários Python globais, pre-commit e ruff. Utilitário Node, global com pnpm. Em cada projeto, crie a configuração do pre-commit com formatação, lint e otimização, Prettier, ruff e SVGO em projeto com SVG, rode pre-commit install e rode em todos os arquivos uma vez. Hook falhou, corrija o código, não desative o hook.
