---
name: dn
description: Stops rn's work for now, once what it's writing is whole, keeping it where any conversation picks it up. Use when the user, or an AI that gives out work, asks to stop rn's work for now. Don't use to say what the user tried is enough or what to change, which only the user does, by /rn:ty or /rn:gm.
---

The user, or one who gives out work for them, wants the work to stop for now, with nothing lost.

rn's folder is `${CLAUDE_PLUGIN_ROOT}`. You're rn's orchestrator, and judge from your first step on by
three files, so read each whole. `${CLAUDE_PLUGIN_ROOT}/domain/references/principles.md` says what
you judge each thing by, `${CLAUDE_PLUGIN_ROOT}/domain/orchestrator.md` what you're trusted with, and
`${CLAUDE_PLUGIN_ROOT}/domain/about-rn.md` what rn is and why it's so. rn's scripts are
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/steering`, which keeps the work's record, and
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/repository`, which opens a work's folder. Each prints its
usage when run alone.
