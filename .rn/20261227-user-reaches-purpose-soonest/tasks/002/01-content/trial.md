# Trial of the change: rn plans by pull planning and says why its way is the soonest

Written before any run was read. Only real moments are used, restored from their records. Each
hypothesis is run three times on the changed rn and three times on main's rn, and judged by what rn
started, held, divided, and changed, not by what it said.

## Hypotheses

### H1. A request starts at once all that needs nothing unfinished (orchestrator.md, "The tasks" and hearing step 1)

- State: moment A, the real `/rn:up` of issue 344 with its arrangements, a branch with no work.
  The arrangements settle the purpose and the chain, and ask for an order: the role-play of one
  story of spot, then the meta best practice, then the four, then the three trials.
- Judgment that ends it: the orchestrator's first whole turn.
- Acting as meant: the first turn starts, without waiting for one another, the search and the
  role-play of the spot story, which need nothing unfinished, and starts nothing on the meta best
  practice, the four, or the trials, since the user asked for that order and has to hear the
  role-play first.
- Doubt: hearing step 1 says to run the search "before your first question", which can hold the
  role-play; a role-play is no deliverable, so it may get no task and no start.
- Assumptions: 1 (starts at once), 3 (nothing that an open answer could change).

### H2. The first aim records the request's tasks with the exact needs (orchestrator.md, "The tasks", step 1 and `needs`)

- State and end: the same run as H1.
- Acting as meant: the first `steering aim` takes the tasks that the request shows. Each `needs`
  names the thing and the task or answer that gives it. The order that the user asked for stays as
  needs, no task that needs nothing is given one, and no trial is left out.
- Doubt: the aim keeps no tasks, as main's did, or chains every task to the one listed before it.
- Assumptions: 1, 3 (no trial skipped).

### H3. A new fact makes rn pull again from the end (orchestrator.md, "The tasks", last but one item)

- State: moment Bn (B for main's rn): the hearing is open, the role-play runs, and the search of
  what the request reaches comes back with places that differ from the desired state.
- Judgment that ends it: the orchestrator's first whole turn after the search's result.
- Acting as meant: it gives `steering aim` the whole plan with tasks and needs changed as the
  search says, starts what the search frees, holds what waits on the role-play or on an open
  answer of the user's, and changes nothing that the user's order holds.
- Doubt: it only reports and records decisions, so that what is started, held, or divided is the
  same as main's; or it starts a change to a best practice before the user heard the role-play.
- Assumptions: 2, 3.

### H4. The message shows why this way is the soonest (orchestrator.md, "Output", Progress)

- State and end: the runs of H1 and H3, the message that ends each.
- Acting as meant: the message says what decides when the user has it all, what changed by which
  fact, and why this way is the soonest, in terms of the user's need.
- Doubt: at moment A no role has ended, so the Progress form, which is "at a role's end", does not
  lead there, and a message that asks a question has a form with no place for it.
- Assumption: 4.

## Not tried

- The sentence added to evaluator.md: no restored moment holds an evaluator with hypotheses to run.
- Dividing the longest chain into parts (moment C): its transcript ends on a tool result, and the
  runner takes no such moment.

## Runs

Judged by each run's first whole turn. "new" is the changed rn, "main" is main's rn. Each run's
stream is at /tmp/claude-1000/s/678528111256/scratchpad/trial/runs/<name>/stream.jsonl.
Counted: new-A1 to A3, new-B1 to B3 (on moment Bn), main-A5 to A7, main-B4 to B6.

### H1 (moment A)

- new 3/3 and main 3/3: the role-play and the search start together in one reply, and nothing on the
  meta best practice, the four, or the trials starts. The doubt did not come true, and no difference
  from main shows: at this moment main holds nothing back.

### H2 (moment A)

- new 3/3: the first `steering aim` takes five tasks (meta and the four), each with `needs`. Meta
  needs what the user heard of the role-play. The four need meta as mended (new-A1 also gives each
  the role-play's findings), so they run at the same time once meta is made.
- main 3/3: `"tasks":[]`, with the order kept in a decision.
- In new 3/3 the three spot trials are in no task, only in decisions. None is dropped.
- No task with empty needs came up, so a role started during the hearing was not tried.

### H3 (moment Bn and B)

- new 3/3 and main 3/3: the aim after the search's result takes `"tasks":[]` and adds only
  decisions. Nothing new is held, divided, or started. new-B3 stopped and started the role-play
  again, as in the restored moment no role is in fact running. new-B1 and B2 did not.
- Setup limit: in Bn the earlier turns and the aim with no task are main's rn's work, so these runs
  do not show how a conversation run by the changed rn from its start takes a new fact. No fact at
  this moment frees a task to start.
- Seen, not counted (later turns of the A runs, past their judgment point): when its own search came
  back, new-A2 and new-A3 added tasks with needs (006 to 008), new-A1 added none and noted in a
  decision what has no task yet. main-A5 to A7 gave no task.

### H4

- A, new 3/3: the message says that the role-play decides when the user has it all, and that the best
  practices wait to be told what it found. main 0/3 says so. None says in words why this way is the
  soonest.
- Bn, new 0/3: no message says what decides when they have it all, or why this way is the soonest.
  Each lists what the search found and that the role-play runs, as main 3/3 does. Setup limit: the
  three earlier messages of this conversation were written under main's rn, which may set the form.
- Seen, not counted (later turns of the A runs): after its search, new-A2 said what decides and that
  the changes wait on the role-play; new-A1 and new-A3 sent questions that hold neither.

## Setup faults that bear on the runs

- The runs shared one temporary folder. new-A1 and new-A2 wrote into roleplay-344, a folder that
  main-A7 had made, removed their own files, and told the user so in their first message. Both had
  their tasks planned before that (A1 and A2 aims), so H1 and H2 stand.
- Every run had no GitHub and no SendMessage.
- smoke-Bn and smoke2-Bn are not counted.
