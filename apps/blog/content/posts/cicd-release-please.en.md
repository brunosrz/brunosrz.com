---
title: "CI/CD and release-please"
description: "CI, CD, matrix, GitHub Actions and release-please, with a prompt."
date: "2026-12-31T12:20:00-03:00"
draft: false
slug: "cicd-release-please"
language: "en"
category: "postagens"
banner: ""
tags: [ci, cd, github-actions, release-please, amigos]
---

# CI/CD and release-please

There is a phrase every programmer has said: "it works on my machine". CI exists to retire that phrase.

CI is continuous integration, CD is continuous delivery. One takes care of development, the other of publishing, in GitHub Actions workflows. CI starts by running pre-commit again, because a hook only runs if it is installed, and on GitHub nobody escapes.

Then, actually compiling on a real system, with a matrix unfolding the workflow across operating systems in parallel. Did it break only on Mac? You find out through CI, without having a Mac. Docker repeats the same environment; CI shows the error where it lives.

Once it passes, the artifact already exists and CD publishes wherever you tell it to: Releases, Pages, Vercel, Cloudflare, VPS, AWS, npm, PyPI, crates.io, with keys in GitHub environments.

release-please keeps a release PR with an automatic changelog and version, the only one authorized to trigger publishing. If it works, tag and release; if it fails, nothing is published.

## Prompt to send to the AI

Set up CI/CD on GitHub Actions: CI on pull requests and pushes with pre-commit, lint, tests and a real build, matrix if it builds for more than one system; CD publishing wherever I indicate, only from an approved PR; release-please as the only one to trigger CD. Show me before activating it and check the first run with me.
