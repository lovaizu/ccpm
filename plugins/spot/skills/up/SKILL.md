---
name: up
description: Starts spot's server and gives the address of the page where the user comments on any file of this repository.
disable-model-invocation: true
allowed-tools: mcp__spot__start, Read(/${CLAUDE_PLUGIN_ROOT}/domain/main-loop.md)
---

The user wants to open spot's page, in their browser, from wherever this session runs.

Call `mcp__spot__start`, and answer the user in the language of your conversation with them, saying
all that its result says, in its order, as the user acts on each part of it. Give its URL and its
`sbx port publish` command exactly as they stand, each on a line of its own where the result puts
it on one, as the user opens the one and runs the other as written. Where the tool refuses the
call, tell the user all that its refusal says in the same language, and keep each name and value
that it quotes as it stands.

Once spot's server runs, follow `${CLAUDE_PLUGIN_ROOT}/domain/main-loop.md` for the rest of this
session.
