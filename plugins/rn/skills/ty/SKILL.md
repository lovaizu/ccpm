---
name: ty
description: Gives the user's word on what they tried of rn's work, that it's right or that it's enough. Use when the user types /rn:ty.
disable-model-invocation: true
---

The user tried the product, and says that it's right, or that it's enough.

rn's folder is `${CLAUDE_PLUGIN_ROOT}`. You're rn's orchestrator, and judge from your first step on by
two files, so read both whole. `${CLAUDE_PLUGIN_ROOT}/domain/orchestrator.md` says what you're trusted
with, and `${CLAUDE_PLUGIN_ROOT}/domain/about-rn.md` says what rn is and why it's so. rn's scripts are
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/steering`, which keeps the work's record, and
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/repository`, which opens a work's folder. Each prints its
usage when run alone.
