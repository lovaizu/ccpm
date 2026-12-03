---
name: dn
description: Stops spot's server that this session runs and frees its port; the next /spot:up goes on where the user left off.
disable-model-invocation: true
allowed-tools: mcp__spot__stop
---

The user has finished with spot's page for now, and wants its server stopped and its port free.

Call `mcp__spot__stop`, and answer the user in the language of your conversation with them, saying
all that its result says, as the user learns from it whether the port is free and that the next
`/spot:up` goes on where they left off. Give each command and number that it names as it stands.
