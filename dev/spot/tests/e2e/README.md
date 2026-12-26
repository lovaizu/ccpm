# E2E test

## Report

The report serves one decision: whether spot's cases hold on its real server and page, so that the
developers can release spot. [case.ts](case.ts) holds the cases, on tidy, the demo project of
[demo.sh](../../video/demo.sh), and a spec of each plays it in Chromium. Each Then of a case is one
value of the report, checked on the page, where the user meets what spot's workers do.

The golden path follows the Walkthrough of
[spot's README](../../../../plugins/spot/README.md#walkthrough).

The golden path also checks that the thread holds still while a worker handles its comment, on the
real page, as the unit tests' DOM lays nothing out. It reads the thread through a whole turn of the
ring that shows Doing, as issue #257 reports a scrollbar that came and went there. It compares the
heights of the state's line and of the row under the reply field in Doing and in Done, as a change
of either moves the thread when the work ends.

The question follows the question on no file in
[spot's README](../../../../plugins/spot/README.md#telling-claude-code-which-part-you-mean-takes-long-and-it-still-guesses-wrong),
and its reply asks what a worker can answer only with the thread before it. The question is a case
of its own, as the golden path follows the Walkthrough, which opens a file first. It ends by
clearing the comments, as no other case presses **Clear comments**.

The pull request's diff takes PR mode's golden path, the review of a pull request that
[How it works in spot's README](../../../../plugins/spot/README.md#how-it-works) describes, in the
unified diff. The rendered diff takes the same path in the diff as rendered. The two cases stand
for the page's parts that draw each view of the diff and lay the threads beside its lines and
blocks, which the unit tests leave out, so that an update of @pierre/diffs that breaks them fails
one. They send the same messages, so the rendered diff replays the pull request's diff's record.
The user sends the second comment at once, so that it waits while the first comment's worker works
on the same file. The second comment names the Python version that tidy needs, as tidy's files
state none, so that the worker makes the fix that the case checks for, where it would rightly ask
the user which version first.

The other cases stand for what else the user does on the page, one for each.

- The HTML file's case points at a part of a slide and stops the work, and the JSON file's case
  comments on a value of a list, as each kind of file has its own way to pick a part.
- The translation's case turns Translate off and on again, as turning it on again takes no new call
  to a model.
- The cards' case answers a card of choices and allows a permission request, on the works of
  [replies.json](../../video/replies.json), which hold both. Its first comment picks a paragraph of
  the rendered file, the user's first way to comment.
- The return's case stops the server and starts it again, as after `claude --resume`, and holds the
  restarted server to the comment's text and the worker's message. It takes a work of
  replies.json that writes and then takes long enough for the server to start again.
- The draft's case writes half a comment, opens another file, and comes back, and then sends it
  while `.spot/` can't be written, as what the user writes must stay until the server keeps it.
- The layout's case opens the main screens of [screens.ts](screens.ts) at 1280 pixels wide, and
  holds their parts, headers, and cards apart, and a rendered file to 320 pixels of text: 20
  full-width characters, about where studies of Japanese find that reading stops getting faster.
  It finds each part, header, and card by the role and name that the user meets, and one that isn't
  there is a fault.

The cases on a file that isn't Markdown, on the translation, the return, and the layout run on the
project of [kinds.sh](kinds.sh), so that tidy itself stays as the recorded works have it. A comment
that no record holds stays Doing.

A thread is beside its line where its card's top and the top of the line's element lie less than
the element's height apart, as the lane puts the open thread's card at its element's top.

The case of the lane's width puts the page in the state where the lane outgrew the drag in spot
0.3.0, as issue #205 reports: the file list's width kept, and the window resized since.

[report.ts](report.ts) counts each Then only from the runs that ran as their case means, and
answers yes only where each case ran, each Then held in every run of its case, and every run ran
as its case means.

Run the test and the report from the top of the repository, once
[setup.sh](../../../README.md#installation) has made the worktree ready:

```console
export SPOT_E2E_RECORDS="$(mktemp -d)"
dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e
bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
```

`--repeat-each=3` after `-c dev/spot/tests/e2e` runs each case three times. Six cases run at once,
for the reason that [playwright.config.ts](playwright.config.ts) gives.

## Records

Each run keeps its records in a folder of its own under `SPOT_E2E_RECORDS`.

- `run.json`: what the run took and how it ended, so that two runs that differ show why.
- `page.jsonl`: each step of the case that the run took, from which the report counts each Then.
- `mod.jsonl`: what the double of the mod did, which the checks of a run read.
- `server.log`: what spot's server printed.
- `trace.zip` and `error-context.md`, for a run that failed: the trace that Playwright kept, and
  the page as it stood.

Each run starts from a clean environment of its own, with a fresh demo project.

## Checks of a run

[checks.ts](checks.ts) checks, from a run's records alone, that the run ran as its case means. The
report counts a run only where it passes them all.

## Checks and judges

Code decides each Then and each check, so no step asks a judge. Each test of a check fails where
that check is taken out: [checks.test.ts](../unit/e2e/checks.test.ts) on the pilot's records and on
copies broken in each way that a check catches, and [report.test.ts](../unit/e2e/report.test.ts) on
copies of the pilot's records.

The double of the mod, [mod.ts](mod.ts), stands in for `hooks/register.ts`, the Claude Code
session it runs in, and spot's workers, so that each run gets the same work, which live workers
would vary. It holds each comment and reply by the mod's own prompts and queues, so that the
comment or reply that waits is the one that the mod holds back. It replays each work at its
recorded time from the work's start, so that each state lasts on the page as long as it did for
the user, and a comment sent while another works on its file waits as it did. It waits for the
user's answer to a permission request, stops a work as the user asks, and answers a translation from
the video's record, by what the page asks.

The double of gh stands in for GitHub's `gh` command in the cases on a pull request, as no pull
request on GitHub comes from the demo project. It answers by the record that the unit tests' double
of gh, [gh.ts](../unit/server/gh.ts), replays.

The works of the golden path, the question, and the pull request's diff come from a record of each
in [recorded/](recorded/), whose `how` says how [record.ts](record.ts) got them. The session that
records them reads none of the settings, plugins, or CLAUDE.md of the user who records it, so that
the workers follow no instruction that a user of spot doesn't share. The cards and the translation
take the video's [replies.json](../../video/replies.json), whose `how` says how
[replies.ts](../../video/replies.ts) got it.

Make a case's record again with the Claude Code that changes it, from the top of the repository,
with the case's slug in `case.ts` and the script that its `project` names:

```console
sh <script> /tmp/tidy-record
bun dev/spot/tests/e2e/record.ts <slug> /tmp/tidy-record dev/spot/tests/e2e/recorded/<slug>/claude-code-<version>.json
```

Then have [recorded.ts](recorded.ts) import the new file in place of the old one, and remove the
old one.

## Stages

The stages of spot 0.3.0's flow, where one session answered each comment in turns of its own, are
in this file's history. Its records and checks gave way to these when spot's workers came.

1. One run of the golden path on a record of Claude Code's Haiku: each check passed, and the report
   counted each Then from its records, as reading them shows. The record showed a fault of
   record.ts, which credited the comment with the file that the reply's work changed after the
   comment was done, so record.ts now ends each work's steps at its end.
2. One run of each case on the records of Claude Code's Opus: each check passed, and the report
   counted each Then from its records, as reading them shows, each thread 1 pixel from its
   element's top. In the pull request's diff, the double took the added line's comment while the
   removed line's worked, and started it only once that one was done. A first try replayed each
   work ten times faster than recorded, which left the removed line's work under a second, less
   than the user takes to send the next comment, so the double replays at the recorded time.
   [records/pilot/](records/pilot/) holds each case's run in a folder named by its slug.
3. Three runs of each case, by `--repeat-each=3`: each check passed, the report answered yes, and
   each Then held in all three runs of its case, each thread 1 pixel from its element's top. The
   runs of a case differed only in times, ids, and the hashes of the commits that each run's fresh
   demo project makes anew, so one run of each case on each push that reaches spot is enough.
4. Three runs of each case, the cases side by side and beside the unit tests: each check passed, and
   the report answered yes each time, so the cases don't lean on each other.

5. Three runs of each of the eleven cases, by `--repeat-each=3` with `--workers=5`: each check
   passed, the report answered yes, and each Then held in all three runs of its case.
   [records/pilot/](records/pilot/) holds a run of each case added since stage 2 in the same way.

6. Once the server, the mod, and the page were joined, three runs of each of the twelve cases, by
   `--repeat-each=3` with `--workers=5`: each check passed, the report answered yes, and each Then
   held in all three runs of its case. [records/pilot/](records/pilot/) holds the first run of each
   case.

The repository keeps only the pilot's records that code reads, `run.json`, `page.jsonl`, and
`mod.jsonl`, as the tests of the checks and of the report read them. The report on
[records/pilot/](records/pilot/) answers yes.
