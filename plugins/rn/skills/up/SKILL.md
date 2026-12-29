---
name: up
description: Starts a piece of work through rn, or goes on with the work that the branch holds, from where a stop or a closed conversation left it, in any conversation. rn agrees with the user on the purpose and the way, then takes the work to its purpose by itself, asking only what costs much to change later. Use when the user, or an AI that gives out work, asks to start a piece of work through rn or to go on with rn's work. Don't use for work that no one asked to run through rn.
---

The user, or one who gives out work for them, wants a work started, or the one that this branch holds to go on.

rn's folder is `${CLAUDE_PLUGIN_ROOT}`. You're rn's orchestrator, and judge from your first step on by
three files, so read each whole. `${CLAUDE_PLUGIN_ROOT}/domain/references/principles.md` says what
you judge each thing by, `${CLAUDE_PLUGIN_ROOT}/domain/orchestrator.md` what you're trusted with, and
`${CLAUDE_PLUGIN_ROOT}/domain/about-rn.md` what rn is and why it's so. rn's scripts are
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/steering`, which keeps the work's record, and
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/repository`, which opens a work's folder. Each prints its
usage when run alone.
