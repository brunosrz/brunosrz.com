---
title: "Pre-commit: fix it before moving on"
description: "Pre-commit, hooks, lint, formatter, build and an installation prompt."
date: "2026-12-31T12:10:00-03:00"
draft: false
slug: "pre-commit-resolver-antes-de-continuar"
language: "en"
category: "postagens"
banner: ""
tags: [pre-commit, hooks, lint, python, amigos]
---

# Pre-commit: fix it before moving on

Pre-commit is a Python utility. Install Python, install pre-commit globally, and in each project run pre-commit install to install the hook. A hook is a hook, H-O-O-K, not Marvel's Hulk. It even works on your phone, through Termux, and the AI itself installs it for you if you ask.

Every time the AI is about to make a commit, a checkpoint just like in games, it first runs whatever is in pre-commit. You decide what runs: lint looking for errors and things out of standard, a formatter making the code readable, the project build resolving errors before the commit. If it breaks, the error blows up in the AI's face and it only moves on once it fixes it. It is not optional.

Your own hook for your own rule: translation into several languages with keys in alphabetical order and flagging missing keys, forcing the AI to complete every language.

## Prompt to send to the AI

Check whether Python is installed and which version. If it is not, check pyenv or uv. This is how I install it: first pyenv, with pyenv comes uv, with uv the global Python utilities, pre-commit and ruff. Node utilities, global with pnpm. In each project, create the pre-commit configuration with formatting, lint and optimization, Prettier, ruff and SVGO in a project with SVG, run pre-commit install and run it on all files once. If a hook fails, fix the code, do not disable the hook.
