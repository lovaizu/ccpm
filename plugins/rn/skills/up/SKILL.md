---
name: up
description: Starts a piece of work through rn, or goes on with the work that the branch holds, from where a stop or a closed conversation left it, in any conversation. rn puts in the user's hands early the least that runs for the one need they settle with it, from what they've already decided, asking only what's theirs. Use when the user, or an AI that gives out work, asks to start a piece of work through rn or to go on with rn's work. Don't use for work that no one asked to run through rn.
hooks:
  UserPromptSubmit:
    - hooks:
        - type: command
          # Exit 2 would block the prompt, and a role's report with it.
          command: python3 "${CLAUDE_PLUGIN_ROOT}/domain/scripts/role" reported || exit 1
---

Follow `${CLAUDE_PLUGIN_ROOT}/domain/orchestrator.md`.
