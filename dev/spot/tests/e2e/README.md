# E2E test

## Report

The report serves one decision: whether spot's cases hold on its real server and page, so that the
developers can release spot. [case.ts](case.ts) holds the cases, on tidy, the demo project of
[demo.sh](../../video/demo.sh), and a spec of each plays it in Chromium. Each Then of a case is one
value of the report.

The golden path is the one in the Walkthrough of
[spot's README](../../../../plugins/spot/README.md#walkthrough). The user comments on lines 5-9 of
`README.md` and replies "Fix it so." in the comment's thread. Then the user resolves the thread.
[golden-path.spec.ts](golden-path.spec.ts) checks these Thens:

- the comment's prompt names the file and the lines
- the sentence that hands the comment on and the answer show in the comment's thread
- the reply's prompt names the same file and lines
- the fixed file shows with no reload
- the sentence that hands the reply on and its answer show in the thread
- Resolve takes the thread off the page

The question is the one of
[spot's README](../../../../plugins/spot/README.md#can-you-ask-claude-code-something-before-you-open-a-file).
With no file open, the user asks Claude Code a question, and replies "And with --check?" in its
thread, which Claude Code can answer only with the thread before it. The question is a case of its
own, as the golden path follows the Walkthrough, which opens a file first.
[question.spec.ts](question.spec.ts) checks these Thens:

- the question's prompt names no file
- the sentence that hands the question on and the answer show in the question's thread
- the reply's prompt holds the thread so far
- the sentence that hands the reply on and its answer show in the question's thread

The pull request's diff is PR mode's golden path, the review of a pull request that [How it works in
spot's README](../../../../plugins/spot/README.md#how-it-works) describes. It runs on tidy checked
out on a pull request's branch, as [pull-request.sh](pull-request.sh) makes it, whose one commit has
`README.md` install tidy with pipx in place of pip. The user switches to PR, opens `README.md`'s
diff, and shows its source, the unified diff that @pierre/diffs draws. The user comments on the
removed line 10, then asks on the added line 7 for it to say that tidy needs Python 3.11 or later.
That comment names the version, as tidy's files state none, so that the session makes the fix that
the case checks for, where it would rightly ask the user which version first. The rendered diff is
the same review on `README.md`'s diff as it opens, rendered, with the blocks that the diff removes
and adds marked: the user comments on line 10 in the removed code block, then on the added paragraph
of line 7. The two cases stand for the page's parts that draw each view of the diff and lay the
threads beside its lines and blocks, which the unit tests leave out, so that an update of
@pierre/diffs that breaks them fails one. They send the same messages, so the rendered diff replays
the pull request's diff's record. [pr-diff.spec.ts](pr-diff.spec.ts) plays each, and
checks these Thens in each:

- the comment's prompt names the removed line of the old side of the diff
- the sentence that hands the comment on and the answer show in the thread beside the removed line
- the comment's prompt names the added line of the new side of the diff
- the sentence that hands the comment on and the answer show in the thread beside the added line
- the fix shows in the diff with no reload

A thread is beside its line where its card's top and the top of the line's element, its number in
the unified diff and its block in the rendered one, lie less than the element's height apart, as
the lane puts the open thread's card at its element's top. Each such Then keeps that distance as
`offset`.

The lane's width is the drag of the border between the file and the lane of threads, in the state
where the lane outgrew the drag in spot 0.3.0, as issue #205 reports: the file list's width kept,
and the window resized since. On `README.md`, in the window of 1280 by 720 pixels that the test
starts with, the user drags the file list's border 100 pixels right, so that the page keeps its
width. The window then grows to 1800 pixels wide, and the file list grows with it. The user drags
the lane's border 50 pixels left, holds it there, and lets it go.
[lane-width.spec.ts](lane-width.spec.ts) checks these Thens:

- the lane takes the width that the border shows during the drag, 50 pixels more than as it started
- the lane keeps that width once the drag ends

The second Then keeps, as `kept`, each width of the lane that the page had the server keep after
the drag, in order, so that the record shows each width that the lane took on its way.

For each Then of each case, [report.ts](report.ts) counts the runs of the case that it held in, out
of the runs that ran as the case means. For each counted run, it gives the line of the run's
`page.jsonl` that shows the Then, or says that the run didn't reach it. It lists each other run
apart, with the check that the run failed and the place in its records. The answer is yes only where
each case ran, each Then held in every run of its case, and every run ran as its case means. Where
the answer is no, the report exits with 1.

Run the test and the report from the top of the repository, once you set up the tools as
[dev/README.md](../../../README.md) says:

```console
export SPOT_E2E_RECORDS="$(mktemp -d)"
dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e
bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
```

`--repeat-each=3` after `-c dev/spot/tests/e2e` runs each case three times.
[dev/checks/check.sh](../../../checks/check.sh) runs each case once and the report on each push.

## Records

Each run keeps its records in a folder of its own under `SPOT_E2E_RECORDS`, or under `spot-e2e` in
the system's temporary folder where `SPOT_E2E_RECORDS` is unset. Playwright names each run's
folder by the case and the repeat, and empties the records' folder as a test starts. A run that
stops at a failed step keeps each record up to that step.

- `run.json`: what the run took and how it went. It holds the run's case, by the title of its
  spec's test, the versions of spot, Bun, Playwright, and Chromium, and the Claude Code and the
  model of the replies that the double replays, and, for a case on a pull request, the version of
  gh whose record the double of gh replays. It also holds how the demo project stood as the run
  started, and how the run ended, with its error.
- `page.jsonl`: one line for each step of the case that the run took, in order, by its name in
  `case.ts`. Each line holds the step's time and whether it passed. The line of a Then also holds
  what the Then saw, or its error.
- `mod.jsonl`: each thing that the double of the mod did, with its time: each command that it took
  from the server, each prompt that it made with the reply recorded for it, each post to the
  server with the server's status, each file that it wrote, and each script that it ran.
- `server.log`: what spot's server printed.
- `trace.zip` and `error-context.md`, for a run that failed: the trace that Playwright kept, and
  the page as it stood.

Each run starts from a clean environment of its own, in the system's temporary folder: a fresh demo
project, made by its case's script, a home of its own, spot's data folder, and the socket between
the server and the double. For a case on a pull request, it also holds the pull request's origin
and the double of gh. The harness, [harness.ts](harness.ts), removes it however the run ends.

## Checks of a run

[checks.ts](checks.ts) checks, from a run's records alone, that the run ran as its case means:

- the run started from a fresh demo project, with no change and no work of spot's kept
- the run ended by its own result, passed, failed, or timed out
- the user took the case's steps in order, and none after a Then that failed
- the double gave each prompt the reply recorded for it alone, posted as the mod posts it, and the
  server took each post

The report counts a run only where it passes them all.

## Checks and judges

Code decides each Then and each check, so no step asks a judge. The tests of the checks and of the
report came first, and each failed before the code that it tests existed:
[checks.test.ts](../unit/e2e/checks.test.ts) on the pilot's records and on copies broken in each way
that a check catches, and [report.test.ts](../unit/e2e/report.test.ts) on copies of the pilot's
records.

The double of the mod, [mod.ts](mod.ts), stands in for `hooks/register.ts` and the Claude Code
session it runs in, so that each run gets the same replies, which a live session would vary. It
takes each command from the server, and runs each script, by the mod's own command table. It makes
each prompt by that table too, so that the prompt that the Thens check is the one that spot's mod
submits. It replays each reply only to the very prompt of its record, so a page that sends other
lines gets no answer.

The double of gh stands in for GitHub's `gh` command in the cases on a pull request, as no pull
request on GitHub comes from the demo project. It answers `gh pr view --json baseRefName`, the
one call of `scripts/pr.ts`, as gh 2.105.0 did for a branch with an open pull request to main, by
the record that the unit tests' double of gh replays,
[gh-2.105.0.json](../unit/scripts/recorded/gh-2.105.0.json), and refuses any other call.

The replies come from a record of each case in [recorded/](recorded/), whose `how` says how
[record.ts](record.ts) got them from `claude -p` on the case's own prompts, each case in a session
of its own on a fresh demo project, as each run starts from one. The session reads none of the
settings, plugins, or CLAUDE.md of the user who records it, so that the replies follow no
instruction that a user of spot doesn't share. Beside the session, record.ts runs a mod of its own
that takes each subagent's report as `hooks/register.ts` does, so that the report reaches the
session only in a turn of its own, in the prompt that the mod gives it in.

The double replays only the replies of its run's case, and posts them in the forms and the order of
`hooks/register.ts` for a prompt that comes while the session is idle:

1. the turn's start, as the session takes the prompt at once
2. the prompt taken
3. each file that the turn changed, or, where the turn handed the comment to a subagent, the turn's
   end, the sentence that it ended with, each file that the subagent changed, and the start of the
   turn that the report comes back in
4. the turn's end
5. the answer, the last text of the turn that ended

Where Claude Code committed and pushed a fix to the pull request, the double writes the files
alone, as the diff runs to the working tree and shows the fix the same either way. It leaves out
what the cases don't show: the header's branch, pull request, and context, which the mod reads
after each turn, and a quick word, which the mod asks for only while Claude Code is busy.
The golden path's pilot's [mod.jsonl](records/pilot/golden-path/mod.jsonl) shows each post, and the
server's status.

Make a case's record again with the Claude Code that changes it, 2.1.341 or later as spot needs,
from the top of the repository, with the case's slug in `case.ts`, `golden-path`, `question`, or
`pr-diff`, whose record the rendered diff replays too, and the script that makes its demo project,
`dev/spot/tests/e2e/pull-request.sh` for `pr-diff` and `dev/spot/video/demo.sh` for the others:

```console
sh <script> /tmp/tidy-record
bun dev/spot/tests/e2e/record.ts <slug> /tmp/tidy-record dev/spot/tests/e2e/recorded/<slug>/claude-code-<version>.json
```

Then have [recorded.ts](recorded.ts) import the new file in place of the old one, and remove the
old one.

## Stages

1. One run of the golden path: each check passed, and the report counted each Then from its
   records, as reading them shows. For each message, the double posted the sentence that the
   session handed it on with, then the files that the subagent changed and the turn that the report
   comes back in, before the answer. [records/pilot/golden-path/](records/pilot/golden-path/)
2. One run of each case: each check passed, and the report counted each Then from its records, as
   reading them shows, each thread 1 pixel from its element's top. [records/pilot/](records/pilot/)
   holds each case's run in a folder named by its slug, the golden path's from the first stage, as
   its run in this one differed from it only in times, ids, and the hash of the demo project's
   commit.
3. Three runs of each case, by `--repeat-each=3`: each check passed, the report answered yes, and
   each Then held in all three runs of its case, each thread 1 pixel from its element's top. The
   runs of a case differed only in times, ids, and the hashes of the commits that each run's fresh
   demo project makes anew, so one run of each case on each push is enough.
4. The lane's width, added once the first three stages had held: one run, then one run of each
   case, then three runs of each case. Each check passed, and the report counted each Then from
   its records, as reading them shows. In each run, the lane's width failed its last Then the same
   way, as spot 0.3.0's page lets the lane outgrow the drag: the lane took 504 pixels during the
   drag, and the page then kept 504, 504, 560, 622, 691, 768, 854, 949, 1055, and 1086.
5. The lane's width on the page that keeps the width the user drags the lane to: one run, then
   three runs of each case. Each check passed, the report answered yes, and each Then held in all
   three runs of its case, the lane 504 pixels wide during the drag and after it, and 504 the one
   width that the page kept. [records/pilot/lane-width/](records/pilot/lane-width/) holds the first
   run.

The repository keeps only the pilot's records that code reads, `run.json`, `page.jsonl`, and
`mod.jsonl`, as the tests of the checks and of the report read them.
