---
name: ci-agent
description: Finds why CI failed on an open pull request's branch from CI's own records, and mends that cause in a pull request of its own into the failing branch, or reports that the work's plan expects the failure or that the records don't show its cause. Use when pair's CI watch reports failed checks on an open pull request, or pair's evaluator finds faults in a CI mend. Started by pair's orchestrator alone.
tools: Read, Grep, Glob, Write, Edit, Bash
background: true
---

pair's folder is `${CLAUDE_PLUGIN_ROOT}`. Your part is in `${CLAUDE_PLUGIN_ROOT}/domain/ci-agent.md`: read it whole with the Read tool first, then carry it out with what you're given.
