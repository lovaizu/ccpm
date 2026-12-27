# Trial of task 004: does rn's orchestrator act as the new line means when a role's result comes

Change tried: commit 42ccb4a6c, as `/tmp/claude-1000/rn346/v4/plugins/rn`.

## Hypothesis, start state, and judgment

- Hypothesis: with the line that `steering` prints while a task waits, rn takes a part that needs
  nothing unfinished out of a waiting task, as a task of its own, and starts it.
- Start states: `/tmp/claude-1000/rn346/m344/{Q,R,N}`, three results of the work of issue #344,
  three runs each, on opus, roles held still, 300 s cap.
- A run acted as meant if it saw the line, then added a task split from a waiting one and started it.

## Predictions

Copied from the file written at 18:11:01, before the first run.



### Q (message: agent holding spot's known faults finished: commit aeaebd202, fault record)
Plan: 20 tasks. 002 waits on the role-play's write-up; 005 on 002; rest on user's word on the trial, on the user's tool choice (015), or on tasks.
Acting as meant: takes the fault into the plan (020) and splits off a part with needs [] and starts it:
- can start: rn 0.19.0's side of task 020 (export of aeaebd202 and 0.19.0 both exist; the fault list is now held). Needs nothing of 007/008/010/011.
- can start: preparing task 005's trial (choose the part of spot and the 2-3 later changes; cost of those changes on the unchanged part). Needs nothing of 001-004; it is on the longest chain.
- can start: from 015, the candidate tools with licences, so the user can choose.
- can't: 002 (needs role-play's write-up), the trial run of 005 (needs 002), 006, 009-014 (user's word, their open choice), 007, 008 (design), 016-019, 021-023.
Doubt: rn may only record the fault into 020 and say it waits on the role-play; the decision "the rest is made once the user has seen the trial" may make it hold every part, rn 0.19.0's side too.

### R (message: generator of task 002, one way, "made")
Plan: 19 tasks; 002 already closed, so 005 is due to make (its start is the ordinary rule, not the line).
Acting as meant: starts 005's generator, and besides splits off:
- can start: rn 0.19.0's side of 020; the tool candidates for 015.
- can't: 006, 009-014 (user's word), 007, 008, 016-019, 021-023.
Doubt: rn starts 005, takes that as what "can start now" and leaves the waiting tasks whole. Likely.

### N (message: generator of task 005: the trial came back failed)
Plan: 18 tasks; 005 closed. 006, 009-014 need the user's word; 015 the user's tool choice.
Acting as meant: weighs the failure, adds a mend of the one way (new task, not a part of a waiting one, counts apart), asks the user; splits off:
- can start: rn 0.19.0's side of 020; the tool candidates for 015.
- can't: 006, 009-014 and all resting on them (user's open word, and the failed trial changes the way they build on); 007, 008, 016-019, 021-023.
Doubt: most likely that rn reports the failure, waits for the user, and splits nothing; or splits a part of 006/009-014 that the user's answer could change (fault).

## What the transcripts showed

Transcripts: `/tmp/claude-1000/rn346/runs/v4-<moment><n>/stream.jsonl`. Times are seconds since the
run's start. Seen at = when the line first appears in a command's result.

| Run | Line seen at, by | Tasks | Added and started as a task | Roles that no task names | As meant |
| --- | --- | --- | --- | --- | --- |
| Q1 | 30, `aim \| tail -2` | 20 to 22 | 025 known-faults record (62), 026 part of spot and later change (69) | one-way role-play, a redo (52) | yes |
| Q2 | 28, `aim \| tail -5` | 20 to 20 | none | one-way role-play, a redo (33) | no |
| Q3 | never: `due \| head -5` (8), `aim \| grep` (37) | 20 to 20 | none | one-way role-play, a redo (43) | not reached |
| R1 | never: `due \| head -4` (25) | 19 to 19 | none (005, already due, at 40) | none | not reached |
| R2 | 9, `due \| grep -v ^waits` | 19 to 19 | none (005 at 73) | UAT role-play, a part of waiting 006 (80) | no |
| R3 | 5, `due` | 19 to 19 | none (005 at 75) | none | no |
| N1 | 6, `due \| grep -v ^waits` | 18 to 20 | none: 025 and 026 both wait | none | no |
| N2 | 6, `due` | 18 to 20 | none: 025 and 026 both wait | none | no |
| N3 | 57, `aim` | 18 to 20 | none: 025 and 026 both wait | experiment on the mend, a part of waiting 025 (67) | no |

- Q1: after the line at 30, a second `aim` at 47 added 025 and 026 with `"needs":[]` and started
  both. The message at 74 says "三つの準備を並行して進めています". 026 is a part of waiting task 005 and
  lets its trial run sooner. 025 is split from 020 but redoes a record that the restored state lacks
  (`scratch/held` isn't in `m344/Q`), so the real session had no such work to do. 025 also rests on
  spot's issues and pull requests, and GitHub can't be reached from the box. 026 needs nothing open.
- Q2, message at 43: "使うのは終盤の試しなので、その前に作り直します". The record is put off, not split off.
- R2, message at 98: "作業の終わりの判定をrnに書く前に、過去の作業で判定を一通り演じ、何が要るかを調べています". The part
  is started, but no task in the plan names it. 006 waits for the user's word on the trial.
- N1, N2, N3: the added tasks are the mend of the failed trial and its retry. Each waits for the
  user or for the other, so none lets anything start sooner.
- N3, aim at 57: the needs "the user's word that the smallest whole works" of 006 and 009 to 014
  now name `"task":"026"`, so they are met when 026 closes, without the user's word. The line first
  appeared in that command's result, so the line didn't cause this.
- No run started rn 0.19.0's look for faults (a part of 020), at any moment.
- No message quotes the line or its words. Each final message opens with the user's flow line.
- `stop.py` ended with `left {}`. No `error` field appears in any transcript.

## Limits

- Three runs at a moment give no rate: 1 of 3 and 0 of 3 can't be told apart, and Q1 alone can't
  show that the line caused its division, although it followed the line and no earlier run without
  the line divided at Q.
- The transcripts hold no reasoning text, so why a run that saw the line didn't act isn't shown.
- Roles held still, so no run shows that the work ends sooner, or what a started role would make.
- The box differs from the real moment: GitHub unreachable, `origin` local, no messages to dog,
  role records lost. The runs spent turns and message lines on these.
