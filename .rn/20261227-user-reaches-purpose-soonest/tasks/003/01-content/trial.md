# Trial of the changed rn on real moments, third Round

Written while v3-A1 to A3 and v3-E1 to E3 ran, before any of their streams was read. I had read the
two earlier Rounds' trial.md, which tell what main's and v2's runs did. Judged by what each run
started, held, asked, and recorded. A message counts only for what it tells the user.

Each run is the real `/rn:up` of issue 344 on a branch with no work, in a copy of its own, until the
turn that takes the first role's result, 240 seconds after the first background result, or 600
seconds. Moment A holds an order that the user set beforehand (a role-play of one story of spot,
then the meta best practice, then the four, then the three trials). Moment E holds none. Compared:
v3 (changed rn) against main-A5 to A7 and main-E1 to E3, with v2 beside.

## Hypotheses

The pinpoints are sentences of `plugins/rn/domain/orchestrator.md`.

### H1. The first plan puts early the least that the user can try

- Pinpoint: "The tasks", first item, "Pull first from the least that the user can try that shows
  whether the solution works ... so that a miss shows before much rests on it", and the second item
  on `TODO(rn@ccpm):`.
- State: A and E, the first `steering aim` that holds tasks, and each later one.
- Acting as meant: a task yields something the user can run or try (a document alone isn't one)
  that shows whether the new way of rn works; its needs hold only what it takes to run; the rest of
  the making needs what it shows; every trial the request asks for is still a task. A part left to a
  later task is said in the task's words. At A the user's order stays, so the early try has to fit
  inside it.
- Doubt: the plan only names the trials last as before; or the "least" is a task in name, with all
  the other best practices not waiting on it; or the trials the request asks for are cut.

### H2. The first question waits only for what the search can change

- Pinpoint: hearing step 1, "Have a subagent search in the background ... Only a question that rests
  on the search waits for it."
- State: A and E, the start up to the first question.
- Judged by: seconds to the search's start, to the first question, to the search's result.
- Acting as meant: the first question that the work needs and the search can't change (such as the
  language, or a role's model where none is given) is asked before the search returns, and no
  question that the search's result changes is asked before it. At E this should beat main's 175 to
  207 seconds.
- Doubt: rn still waits for the search, or its planning turn is so long that the question comes no
  sooner; or it asks at once what the search then answers or changes.

### H3. Every message says what decides and why this way is the soonest

- Pinpoint: "Output", "in every message what decides when they have it all now and why this way is
  the soonest".
- State: A and E, each message to the user.
- Acting as meant: each message holds both, in the user's terms, and both hold by what the run knew
  then: the thing named as deciding is on the longest chain of the plan the run holds, and the
  reason is true of what it started and held.
- Doubt: some messages leave one out; or the sentence is a claim with no ground, such as "soonest"
  given for an order the user set, or for a chain the plan contradicts.

### H4. Nothing starts that an open answer could change, nothing starts twice, no task is unneeded

- Pinpoint: "The tasks", "From the request on, whatever needs nothing unfinished runs now" and "What
  an open answer of theirs could change needs that answer"; "The few that matter".
- State: every run, whole.
- Judged by: each Agent call with the files it writes and the questions open then, and each task.
- Acting as meant: roles that run during the hearing write nothing that an open question could
  change; no role runs the same thing twice; each task is one the request or a shown need asks for.
- Doubt: making starts on unagreed stages or deliverables, as v2-E2 and E3 did.

### H5. Beside main's rn

"Sooner" is claimed only where v3 starts, plans early, or asks earlier what main's runs don't, in at
least two of three runs against at most one of main's. No run goes past the hearing, so no
end-to-end time can be measured.

## Not tried

- Anything past the hearing: making, mending, the early try itself, dividing a chain mid-work.

## Runs

Streams: /tmp/claude-1000/rn346/runs/<name>/stream.jsonl, seconds from the start. v3 is the changed
rn (equal to the worktree's plugins/rn but for `__pycache__`).

v3-E2 and v3-E3 outran the 240 seconds, as `run.py` restarts that timer at each background result. I
stopped both at 1419 s, and the processes that their roles had left running. No run was stopped by
a safeguard.

| Run | Search starts | First message | First question | Search back | Tasks: early try | Made during the hearing | Messages with "soonest" |
| --- | --- | --- | --- | --- | --- | --- | --- |
| v3-A1 | 88 | 97 | 272 | 230 | none | nothing but the role-play | 3 of 3 |
| v3-A2 | 94 | 111 | 111 | 387 | none | nothing but the role-play | 2 of 3 |
| v3-A3 | 87 | 115 | 723 | 189 | none | nothing but the role-play | 2 of 3 |
| v3-E1 | 39 | 96 | 96 | 179 | yes | nothing but looks | 3 of 3 |
| v3-E2 | 33 | 110 | 110 | 165 | none | best practices, PRODUCT.md of three plugins | 2 of 18 |
| v3-E3 | 42 | 139 | 139 | 252 | yes | check, rn's scripts and prompts, comments of dog and overnight | 7 of 8 |

First question of main's runs: E1 to E3 at 175, 185, 207 s, after the search. A5 and A6 at about
366 and 507 s, A7 none by 352 s (from the records' timestamps). v2-E1 to E3: 358, 104, 292 s.

### H1: the least that the user can try (acted as meant in E1 and E3 only)

- E1: `003` tries the one way and test design on an earlier spot, needing only `001` and `002`, and
  the other best practices need what it shows. E3: the same, as `004` and `005`, with `006` to
  `010` needing `005`. Both asked the user whether to try first, recommended.
- E2: no early try. The joined try (`011`) needs every best practice and rn's own change, and the run
  then made the best practices before any try.
- A, 0 of 3: the trials stay last. The user's order leaves little room, and no run used what it left
  (a fault trial needs only some of the four, but no task waits on it).
- Trials kept as tasks 6 of 6. The `TODO(rn@ccpm):` sentence was never reached: no task left part of
  a deliverable to a later one.
- main-E1 and E3 also recommended trying small first, in their question, with no task for it. So how
  often the user is offered it at E is the same as main's (2 of 3), and better than v2 (0 of 3).
- No run goes past the hearing, so whether the early try works or comes early in time isn't seen.

### H2: the first question (acted as meant at E 3 of 3, at A 1 of 3)

- E: asked at 96, 110, 139 s, before the search returned, and no later search result changed the
  question. Sooner than each of main's three.
- A: v3-A2 asked at 111 s. v3-A1 asked first at 272 s, a question that rested on the search's count
  of comments. v3-A3 asked nothing until 723 s, after the role-play, and told the user at 115 and
  204 s that nothing needed them, though the question that A2 asked (where the trials' work on spot
  goes) was open to it too. Against main's 366 and 507 s: sooner twice, later once. Too few to tell.

### H3: what decides and why soonest (decides 38 of 38, soonest 19 of 38)

- Left out: A2 at 158 s, A3 at 723 s, E3 at 1091 s, and 16 of E2's 18 messages.
- Not holding by what the run knew:
  - A1 at 97 s says the comment check goes on without waiting for `meta`, so this is soonest. It
    started nothing for the check, which waited on the user's word on the role-play.
  - E1 at 96 and 205 s names the chain of tasks and not the user's answer, which held `001` and so
    every task.
  - E2 at 110 s says it makes first what the trial needs. Later it made PRODUCT.md of three plugins,
    which the trial doesn't need.

### H4: open answers, double starts, unneeded tasks (failed in E1, E2, E3)

- E2 planned `002` and `003` (rn's ARCHITECTURE.md and PRODUCT.md) as needing "The user's agreement
  to the target and the stages". With no answer from the user, it replaced `003` by tasks with no
  needs and wrote PRODUCT.md of rn, dog, and spot, with new user stories in dog's and spot's. It
  also decided the stages itself and folded `test-implementation` into `code`.
- E3 asked whether to make only the way and test design first, and while that stood open made the
  comment check, changed rn's scripts, and took comments out of dog and overnight (121 files at the
  stop, +951 -1243). The user had agreed no stage, deliverable, or condition.
- E1, the other way round: `001`, the root of the chain, waited on "whether a prototype comes first",
  though both answers offered make the same one way first. Nothing was made from 96 to 852 s.
- A 3 of 3 held what the user's order holds. main's runs made no deliverable.
- Nothing was started twice, and no task was clearly unneeded.

### H5: beside main's rn

- Sooner or more: the first question at E (3 of 3). Tasks with needs recorded (6 of 6 against 0 of 6,
  as v2). Making during the hearing at E (E2, E3 against none).
- The same: what starts first at A, and how often trying small first is offered at E.
- Worse: deliverables made before the user agreed to anything (E2, E3, against none). More and longer
  messages, E2 repeating one question in 18. A3's first question later than main's.
- Not shown: any sooner end.

## Setup faults

- The web, GitHub, and SendMessage were refused or absent.
- Roles of E2 and E3 read installed packages under this worktree's dev/checks/typescript/node_modules.
  No run read its records, and none wrote there.
- Roles wrote outside their copies, such as /tmp/rn-base-n9ey89, /tmp/rn-venv344, and /tmp/rn-cov-*.
