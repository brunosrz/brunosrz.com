---
title: "Gente, por favor: usem GitHub"
description: "GitHub com IA, issue como plano e PR como auditoria, com prompt."
date: "2026-12-31T12:00:00-03:00"
draft: false
slug: "github-salva-vida"
language: "pt-BR"
category: "postagens"
banner: ""
tags: [github, ia, issue, pull-request, amigos]
---

# Gente, por favor: usem GitHub

GitHub salva a vida de quem programa com IA. E eu falo isso principalmente pra quem veio de jogo, onde essa prática infelizmente não existe. Com IA, ela vira obrigatória.

Programar com IA é programação em pares: você e outra pessoa programando junto. O GitHub foi feito exatamente pra isso, trabalhar em equipe. A IA faz parte da sua equipe, seja ela o ChatGPT, o Codex, o Claude Code, o Gemini, o Antigravity, ou um agente trabalhando fora do seu computador e só te entregando o resultado. Pra ela trabalhar direito, precisa ser GitHub, ou GitLab, qualquer um deles.

## Issue é o plano

Uma issue é um plano. Só que não é um plano preso no contexto e no histórico do agente: é um plano no GitHub. É só pegar o link e mandar pro agente, ele lê e já sabe o plano. Precisou modificar, ele modifica lá. Muito mais fácil do que ele criar um arquivo que só ele vê, e você ter que caçar onde está, copiar e mandar pra outro agente. Você só fala o número, fala pra pesquisar, ele encontra.

Plano normal dentro do contexto o agente esquece. Fica grande, ele faz metade e diz que está pronto. Na issue ele fica mais exigente e não esquece: se você percebe que ele desviou, é só falar "dá uma olhada na issue de novo", ele vai lá, lê, e volta pro rumo.

## PR é a auditoria

Você não precisa abrir arquivo por arquivo pra ver se ela mexeu. Aparece o diff, a diferença: o que foi adicionado, removido e modificado. Você vê no diff o que ela realmente trabalhou e faz a auditoria.

E não precisa revisar cada commit. Deixa trabalhando de noite, no outro dia tem cinco PRs em stack, um empilhado no outro, cada um com dezenas de commits. Você olha o diff total de cada PR, lê o textinho descrevendo o que mexeu, confere se era o que você pediu e passa pro próximo. Achou coisa errada no meio da stack? Fala "em tal PR você fez errado", ele volta naquela branch, resolve e atualiza a stack inteira pra seguir do jeito certo. Isso é magia.

## Backup e histórico

Mesmo com a IA modificando direto os seus arquivos, onde está o backup se você não usa GitHub? Lá vai você fazer backup manual. Com GitHub está tudo salvo na nuvem, com histórico e registro de tudo. Quer desfazer uma mudança, tem o commit exato. Quer desfazer só uma parte, tem o diff pra restaurar só aquele pedaço.

## O fluxo

Não manda executar logo de cara. Primeiro o plano, depois a issue, depois o PR, e só para quando todos os checks da issue estiverem completos. Plano com múltiplas etapas: cada etapa vira uma issue e um PR em stack, com GH Stack, tudo empilhado pra revisar.

Prompt pra mandar pra IA:

```text
Antes de executar qualquer coisa, monte um plano completo do que eu pedi e me mostre aqui no chat. Depois que eu aprovar o plano, crie uma issue no GitHub com esse plano, com checklist de tudo que precisa ser feito. Se o plano tiver múltiplas etapas, cada etapa vira uma issue própria.

Depois desenvolva o pull request dessa issue, usando GH Stack se houver mais de uma etapa, um PR empilhado por etapa. Só pare de desenvolver quando todos os checks da issue estiverem completos. Quando a lista inteira estiver feita, aí sim me diga que está pronto, mostrando o que foi feito em cada check.

Se em algum momento você se perder ou fizer algo fora da issue, volte, releia a issue e corrija na branch certa, atualizando a stack.
```

Usem GitHub. É a ferramenta de equipe perfeita pra era da IA, porque a IA é sua equipe.
