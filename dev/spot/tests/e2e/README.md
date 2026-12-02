# E2E test

## Report

The report serves one decision: whether spot's golden path holds on its real server and page, so
that the developers can release spot. The golden path is the one in the Walkthrough of
[spot's README](../../../../plugins/spot/README.md#walkthrough). On tidy, the demo project of
[demo.sh](../../video/demo.sh), the user comments on lines 5-9 of `README.md` and replies
"Fix it so." in the comment's thread. Then the user resolves the thread.
[case.ts](case.ts) holds the case, and [golden-path.spec.ts](golden-path.spec.ts) plays it in
Chromium. Each Then of the case is one value of the report:

- the comment's prompt names the file and the lines
- the answer shows in the comment's thread
- the reply's prompt names the same file and lines
- the fixed file shows with no reload
- the reply's answer shows in the thread
- Resolve takes the thread off the page

For each Then, [report.ts](report.ts) counts the runs that it held in, out of the runs that ran as
the case means. For each counted run, it gives the line of the run's `page.jsonl` that shows the
Then, or says that the run didn't reach it. It lists each other run apart, with the check that the
run failed and the place in its records. The answer is yes only where each Then held in every run,
and every run ran as the case means. Where the answer is no, the report exits with 1.

Run the test and the report from the top of the repository, once you set up the tools as
[dev/README.md](../../../README.md) says:

```console
export SPOT_E2E_RECORDS="$(mktemp -d)"
dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e
bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
```

`--repeat-each=3` after `-c dev/spot/tests/e2e` runs the case three times.
[dev/scripts/check.sh](../../../scripts/check.sh) runs the case once and the report on each push.

## Records

Each run keeps its records in a folder of its own under `SPOT_E2E_RECORDS`, or under `spot-e2e` in
the system's temporary folder where `SPOT_E2E_RECORDS` is unset. Playwright names each run's
folder by the case and the repeat, and empties the records' folder as a test starts. A run that
stops at a failed step keeps each record up to that step.

- `run.json`: what the run took and how it went. It holds the versions of spot, Bun, Playwright,
  and Chromium, and the Claude Code and the model of the replies that the double replays. It also
  holds how the demo project stood as the run started, and how the run ended, with its error.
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
project, a home of its own, spot's data folder, and the socket between the server and the double.
The harness, [harness.ts](harness.ts), removes it however the run ends.

## Checks of a run

[checks.ts](checks.ts) checks, from a run's records alone, that the run ran as the case means:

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

The replies come from [recorded/claude-code-2.1.334.json](recorded/claude-code-2.1.334.json), whose
`how` says how [record.ts](record.ts) got them from `claude -p` on the case's own prompts. The
double posts them in the forms and the order of `hooks/register.ts` for a prompt that comes while
the session is idle:

1. the turn's start, as the session takes the prompt at once
2. the prompt taken
3. each file that the turn changed
4. the turn's end
5. the sentence that the turn ended with, where it handed the comment to a subagent
6. the answer

It leaves out what the golden path doesn't show: the header's branch, pull request, and context,
which the mod reads after each turn, and a quick word, which the mod asks for only while Claude Code
is busy. The pilot's [mod.jsonl](records/pilot/mod.jsonl) shows each post, and the server's status.

Make the record again with the Claude Code that changes it, from the top of the repository:

```console
sh dev/spot/video/demo.sh /tmp/tidy-record
bun dev/spot/tests/e2e/record.ts /tmp/tidy-record dev/spot/tests/e2e/recorded/claude-code-<version>.json
```

Then have [recorded.ts](recorded.ts) import the new file in place of the old one, and remove the
old one.

## Stages

1. One run of the case, which is also each case once, as the test holds one case: each check passed,
   and the report counted each Then from its records, as reading them shows.
   [records/pilot/](records/pilot/)
2. Three runs of the case, by `--repeat-each=3`: each check passed, and each Then held in all
   three. The runs didn't differ, so three runs is the number for later runs.
   [records/three-runs/](records/three-runs/)
