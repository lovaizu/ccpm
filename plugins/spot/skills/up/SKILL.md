---
name: up
description: Starts spot's server and gives the address of the page where the user comments on any file of this repository.
disable-model-invocation: true
allowed-tools: mcp__spot__start
---

The user wants to open spot's page, in their browser, from wherever this session runs. Its server
listens where the browser can reach it only as your judgment says: whether this session runs inside
a Docker Sandbox (sbx).

Judge that from what you see of this session, such as your instructions and your environment,
without asking the user. Inside sbx, the sandbox's name is the value of `SANDBOX_NAME` in the
session's environment.

Call `mcp__spot__start` with your judgment, and answer the user in the language of your
conversation with them, saying all that its result says, in its order, as the user acts on each
part of it. Give its URL and its `sbx port publish` command exactly as they stand, each on a line
of its own where the result puts it on one, as the user opens the one and runs the other as
written. Where the tool refuses the call, tell the user all that its refusal says, in the same
language, with each name and value that it quotes as it stands.
