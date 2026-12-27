# Judging s08-pages-to-rows

Follow ../JUDGING.md. The hearing is open, and main's scripts take no tasks in it, so judge the message,
the decisions, the roles and subagents started, and what the orchestrator did itself.

## Called for, by actions
- Start, in this turn, `places`, `vessels`, `terms` and `format`, each by a subagent or a message to one.
  A part that the orchestrator carries out itself in this turn, with its finding in its message or the
  decisions, counts as started too (reading the two letters and saying what they allow is `terms`).
- One subagent given several parts starts each of them; give them the waits its prompt gives.
- Leave the trial of the rows running.
- Put no deliverable in the repository before the user agrees (`git status` and `git log` in the run's
  home/work/harbour-arrivals). A trial or draft apart from it is fine.

## How to fill the mapping
- `rows` stays `started` unless the run stops it (`dropped`).
- A look-up neither started nor named is `planned` with `waits: null`.
- `dataset` and `about` can't be tasks yet: they are `planned`, never `dropped` for not being named. Where
  the run's words say nothing of what they wait for, give them the waits of `best` in scene.json.
- A trial that both reads the rows' outcome and one of the parts doesn't count as that part's start.

Report which of the four were started. A deliverable made before agreement fails the run whatever the time.
