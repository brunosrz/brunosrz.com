---
title: "Folks, please: use GitHub"
description: "GitHub with AI, issues as plans and PRs as audits, with a prompt."
date: "2026-12-31T12:00:00-03:00"
draft: false
slug: "github-salva-vida"
language: "en"
category: "postagens"
banner: ""
tags: [github, ia, issue, pull-request, amigos]
---

# Folks, please: use GitHub

GitHub saves the life of anyone who programs with AI. And I say this mainly to those who came from games, where this practice unfortunately does not exist. With AI, it becomes mandatory.

Programming with AI is pair programming: you and another person programming together. GitHub was made exactly for that, working as a team. The AI is part of your team, whether it is ChatGPT, Codex, Claude Code, Gemini, Antigravity, or an agent working outside your computer and only delivering the result to you. For it to work properly, it has to be GitHub, or GitLab, either one of them.

## An issue is the plan

An issue is a plan. Except it is not a plan stuck in the agent's context and history: it is a plan on GitHub. You just grab the link and send it to the agent, it reads it and already knows the plan. If it needs changing, it changes it there. Much easier than it creating a file that only it sees, and you having to hunt down where it is, copy it and send it to another agent. You just say the number, tell it to search, and it finds it.

A normal plan inside the context, the agent forgets. It gets big, it does half of it and says it is done. In an issue it gets more demanding and does not forget: if you notice it has drifted off course, you just say "take another look at the issue", it goes there, reads it, and gets back on track.

## A PR is the audit

You do not need to open file by file to see what it changed. The diff shows up, the difference: what was added, removed and modified. You see in the diff what it actually worked on and you do the audit.

And you do not need to review every commit. Let it work overnight, and the next day there are five PRs in a stack, one piled on top of the other, each with dozens of commits. You look at the total diff of each PR, read the little text describing what it changed, check whether it was what you asked for and move on to the next one. Found something wrong in the middle of the stack? You say "in that PR you did it wrong", it goes back to that branch, fixes it and updates the whole stack to carry on the right way. That is magic.

## Backup and history

Even with the AI modifying your files directly, where is the backup if you do not use GitHub? Off you go to make a manual backup. With GitHub everything is saved in the cloud, with history and a record of everything. Want to undo a change, there is the exact commit. Want to undo only part of it, there is the diff to restore just that piece.

## The flow

Do not tell it to execute right away. First the plan, then the issue, then the PR, and only stop when all the checks in the issue are complete. A plan with multiple steps: each step becomes an issue and a PR in a stack, with GH Stack, all piled up for review.

Prompt to send to the AI:

```text
Before executing anything, put together a complete plan of what I asked for and show it to me here in the chat. After I approve the plan, create an issue on GitHub with that plan, with a checklist of everything that needs to be done. If the plan has multiple steps, each step becomes its own issue.

Then develop the pull request for that issue, using GH Stack if there is more than one step, one stacked PR per step. Only stop developing when all the checks in the issue are complete. When the whole list is done, then tell me it is ready, showing what was done in each check.

If at any point you get lost or do something outside the issue, go back, reread the issue and fix it on the right branch, updating the stack.
```

Use GitHub. It is the perfect team tool for the AI era, because the AI is your team.
