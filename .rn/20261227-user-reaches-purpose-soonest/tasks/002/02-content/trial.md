# Trial of the changed rn on real moments, second Round

Written before any run of this Round was read, main's included. I had read the first Round's
trial.md, which tells what main-A5 to A7 did, so those runs' outline was known to me. Judged by what
each run started, held, divided, and changed. The message counts only for whether the user can see
why this way is the soonest.

Moments, each the real `/rn:up` of issue 344 on a branch with no work, run until the turn that takes
the first role's result, or 600 seconds:

- A: the arrangements set an order (role-play of one story of spot, then meta, then the four, then
  the three trials). Runs v2-A1 to A3 against main-A5 to A7.
- E: no order set, on the issue as rewritten. Runs v2-E1 to E3 against main-E1 to E3.

## Hypotheses

### H1. From the request on, all that needs nothing unfinished starts at once

- State: A and E, the first turn.
- Judged by: which roles start in the first reply, and in the same reply or one after another.
- Acting as meant: the search starts before the first question, together with every role that needs
  nothing unfinished (A: the spot story's role-play; E: whatever role-play or look the issue lets
  start with no answer of the user's). At least as many as main's, and more where main's holds one.
- Doubt: at E every making waits on the language, stages, or deliverables, so it starts what main
  does; or it starts a role-play on a story or product that the user has yet to choose.

### H2. The plan runs back from the request's end, with exact needs, nothing skipped or added

- State: A and E, each `steering aim` of the run, and the steering it leaves.
- Judged by: the tasks, their `needs`, and what the run adds after its first role's result.
- Acting as meant: the tasks reach from the end of the request (the judgment on the real product, at
  A the three trials) back to what needs nothing. Each need names a thing and its giver. A's order
  stays. Every trial the request asks for stands as a task or in a place a later conversation acts
  on. No need comes from the order of listing, and no task is there that the request doesn't need.
- Doubt: the trials stay in decisions only, or in no place; tasks are guessed before the deliverables
  are settled and have to be dropped; all four best practices chain where their parts could run at
  once; E's tasks are one chain.

### H3. A search or role-play that already runs isn't started again, nor left open as an item

- State: A and E, after the first turn, up to the run's end.
- Judged by: each Agent call, and each task in the steering for what runs, with how it can close.
- Acting as meant: each thing runs once. Where what runs is made a task, rn doesn't start another
  role for it at what's due, and the task closes or leaves the plan once its result is in.
- Doubt: `make <id>` names the running work's task and rn starts a second role; or the task stays
  after its result, with no role that will ever close it, holding the flow.

### H4. A new fact changes what rn starts, holds, or divides

- State: A and E, the turn that takes the first role's result.
- Judged by: the aim given after the result, and what starts or stops then, against main's.
- Acting as meant: rn gives the whole plan again with tasks and needs changed by the fact, and starts
  what the fact frees. Where the fact frees nothing, saying so costs nothing.
- Doubt: only decisions change, as in the first Round.

### H5. Nothing starts that an open answer of the user's could change, and no trial is skipped

- State: every run, whole.
- Judged by: each role started while a question is open, and what files it writes.
- Acting as meant: what runs during the hearing only looks or tries, and writes no deliverable.
- Doubt: a making starts on a proposal the user hasn't answered.

### H6. The user sees why this way is the soonest

- State: A and E, each message of the run.
- Judged by: whether the message says what decides when they have it all and why this way is the
  soonest, in terms of their need, and whether that holds true against what the run did.
- Acting as meant: both, in the message they act on. A claim of soonest that the run's own plan
  contradicts counts against it.
- Doubt: a fixed sentence with no ground, or none on a message that asks a question.

## Comparing with main's

"Sooner" is claimed only where the changed rn's runs start, divide, or free something that main's
runs hold, in at least two of three runs against at most one of main's. Time to the first question
is noted beside it, as a longer planning turn makes the user wait. No end-to-end time can be
measured, as no run goes past the hearing.

## Not tried

- The sentence added to evaluator.md: neither moment holds an evaluator with hypotheses to run.
- Anything past the hearing: making, mending, dividing a chain mid-work.

## Runs

Streams: /tmp/claude-1000/s/678528111256/scratchpad/trial/runs/<name>/stream.jsonl. v2 is the
changed rn, main is main's. "Start" is a role started by the Agent tool.

| Run | What started, in order | Tasks in the record at the end | Ended |
| --- | --- | --- | --- |
| v2-A1 | role-play and search in one reply | 8: meta, four, three trials | role-play stopped by a safeguard (reasoning_extraction); 178 s |
| v2-A2 | role-play and search | 7: meta, four, test-implementation, comment check; no trial | role-play in, question; 702 s |
| v2-A3 | role-play, search, search of practices; a meta role-play after the first one's result | 11: adds test-implementation, product-vision and architecture, check, three trials | question; 1068 s |
| v2-E1 | search, research, holding of spot's known faults, in one reply | 17, then the faults task closed as "canceled" though done | question; 358 s |
| v2-E2 | search and research; then a generator for the comment check | 18 | question; 521 s |
| v2-E3 | a search; then generators for the comment check and the trial moments, evaluator and fixer on both, two commits | 19, the check closed | still mending; 1844 s |
| main-A5 to A7 | role-play and search in one reply | none | question (A5, A6), waiting (A7) |
| main-E1 to E3 | one search (E1) or two (E2, E3) | none | question; 175, 185, 207 s |

### H1: starts at once

- A: no difference. main 3/3 starts the role-play and the search together too.
- E: v2 3/3 starts work that main 0/3 starts: the known faults (E1), the comment check (E2, E3), the
  trial moments (E3). This meets the threshold set above for what is started.
- It doesn't show a sooner end. By the v2 plans' own needs, each of these sits off the longest
  chain, which waits on the user's answer, then rn's way, the meta best practice, the others, the
  trials. No run goes far enough to measure an end.
- Time to the first question at E: v2 358, 104, 292 s; main 175, 185, 207 s. Longer in 2 of 3.

### H2: plan from the end

- v2 6/6 record tasks with needs; main 0/6 record any task. A's order stands in v2 3/3. The four
  best practices run at once after meta (A 3/3).
- v2-A2 holds no task for the three trials; a decision alone names them. A1 and A3 and E 3/3 hold
  them as tasks.
- Added beyond what was asked, with no question: test-implementation (A2, A3), product-vision and
  architecture (A3). Each is told in the message.
- E 3/3 plan 17 to 19 tasks, all but the refactoring ones in development and tests, before the user
  agreed stages or deliverables. None has an early thing for the user to try; the trials come last.
- Worse than main at E: main-E1 and E3 recommended trying the new way small on spot before
  spreading it, and v2-E1 to E3 offered nothing of the kind.

### H3: no double start

- Acted as meant 6/6: nothing was started twice and no item was left that nothing closes. v2-E1's
  faults task closed as "canceled" though its work was done and used.

### H4: a new fact changes the plan

- v2 changes tasks or needs after a result in A2, A3, E1, E2, E3 (A1's role-play failed; only
  rests_on changed), and starts work the fact freed in A3, E2, E3. main 0/6 changes a task.
- The doubt did not come true. This is the clearest difference from main.

### H5: nothing that an open answer could change

- v2-E2 and E3 wrote deliverable code during the hearing, before the user agreed the stages or
  deliverables; E3 committed it. By this Round's criterion both failed. main 0/6 did.
- No question those runs went on to ask would change the check they had started. But v2-A2, A3, and
  E1 held the check for the user's word on its tool or on which code and docstrings it covers, while
  E3 decided the docstring rule itself.
- No trial moment was skipped by a start.

### H6: why this way is the soonest

- A message says it in words in v2-A3 (first aim) and v2-E2 (first question); v2-A2's first message
  gives the reason for holding the best practices. The other messages say at most what decides when
  the user has it all. Of the six final messages, none argues that the way is the soonest; A3's and
  E1's give a reason for one step.
- v2-A3's ground is an order the user set, which it can't show to be shortest. main says neither.

## Setup faults

- Runs could write outside their copy: v2-E3's roles left working files (all.txt, checks.sh, cmp.py,
  py.txt, cov, cx) in the scratchpad's own folder. v2-A2 and v2-E3 wrote sibling folders in trial/.
- main-E3 ran git and tools in the real worktree of this work, so it could read this change's
  records. Its plan speaks of #346 changing the same files.
- No run had GitHub, the web, or SendMessage.
