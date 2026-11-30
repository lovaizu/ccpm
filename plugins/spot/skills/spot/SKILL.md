---
name: spot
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

Call `mcp__spot__start` with your judgment, and answer the user with its result as it stands, as
the user acts on each word of it. Where the call is refused, tell the user why, in its own words.
