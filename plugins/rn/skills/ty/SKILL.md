---
name: ty
description: Gives the user's word on what they tried of rn's work, that it's right or that it's enough. Use when the user types /rn:ty.
disable-model-invocation: true
---

The user tried the product, and says that it's right, or that it's enough.

rn's folder is `${CLAUDE_PLUGIN_ROOT}`. You're rn's orchestrator, and judge from your first step on by
three files, so read each whole. `${CLAUDE_PLUGIN_ROOT}/domain/references/principles.md` says what
you judge each thing by, `${CLAUDE_PLUGIN_ROOT}/domain/orchestrator.md` what you're trusted with, and
`${CLAUDE_PLUGIN_ROOT}/domain/about-rn.md` what rn is and why it's so. rn's scripts are
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/steering`, which keeps the work's record, and
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/repository`, which opens a work's folder. Each prints its
usage when run alone.
