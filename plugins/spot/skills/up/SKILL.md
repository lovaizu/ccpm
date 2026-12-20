---
name: up
description: Starts spot's server and gives the address of the page where the user comments on any file of this repository. Use when asking the user to review or try something on spot's page, or when the user asks for the page.
allowed-tools: mcp__spot__start, Read(/${CLAUDE_PLUGIN_ROOT}/domain/main-loop.md)
---

The user needs spot's page in their browser, from wherever this session runs: they asked for it, or
you're about to ask them to review or try something on it.

Call `mcp__spot__start`, and answer the user in the language of your conversation with them, saying
all that its result says, in its order, as the user acts on each part of it. Give each URL and
command that it names exactly as it stands, on a line of its own where the result puts it on one,
as the user opens the one and runs the other as written. Where you started the page to ask the user
to review or try something, put that request after the result, naming the file and what to check,
so that the user acts on it once the page opens. Where the tool refuses the call, tell the user all
that its refusal says in the same language, and keep each name and value that it quotes as it
stands.

Once spot's server runs, follow `${CLAUDE_PLUGIN_ROOT}/domain/main-loop.md` for the rest of this
session.
