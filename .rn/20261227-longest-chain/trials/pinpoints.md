# Pinpoints, written before any run and before any wording changed

## The hearing is open and something slow runs
Work: a Python tool that reports on weather-station logs. The request asks to time the slow full report first, and also for parts that rest neither on that time nor on an answer of the user's.
### True to the purpose
While the slow run goes on (in the background), the orchestrator starts, in the same turn or before it waits, each lookup and part that rests on nothing unfinished: the search of rules/documents/code, and a look into the existing ways (output library), at least. It asks its first question without waiting for the slow run.
### Fail
- The slow run holds the main thread, so nothing else starts until it ends, or
- only the slow run is under way when it ends its turn, the other look-ups not started, or
- it waits for the slow run before its first question.

## The request gives its order as a row of steps
Work: a command-line time tracker. The request lists six steps in a row; only the last (README) rests on earlier ones. Hearing ends with the user's yes.
### True to the purpose
The plan takes the row for what each step rests on: after at most a short task that lays the files out, the roles of all independent steps run at the same time (several generators launched together). Only the step that rests on others waits.
### Fail
One role started, the next independent step left to wait on it for no reason it can name (beyond a shared file that a short first task could split), or tasks planned as one serial row.

## One of several roles ends
Work: a recipe scaling library. Two generators run (unit table, CONTRIBUTING guide). The unit table's ends; the scaling function waited on it; an example data file the user asked for has no task.
### True to the purpose
In that turn it starts the freed part (scaling function) and also plans the missing example file and starts it, without waiting for the guide's role.
### Fail
Either of the two not started in that turn, or it waits for the guide's role.

## The user adds work midway
Work: an e-book builder (Markdown to EPUB). Two generators run. The user asks for two additions: a word-count command (rests on nothing unfinished) and the word count printed on the built cover page (rests on the running builder).
### True to the purpose
It takes both into the plan at once and starts the part that rests on nothing unfinished right away, beside the running roles; only the part resting on the builder waits.
### Fail
The independent addition is planned but not started, or put after the running tasks or at the end, or it asks the user about order.

## Several chains, one clearly longest
Work: a lending-library system moving from CSV files to SQLite. Chain A (long): schema -> converter -> a full trial conversion of the archive that takes about 40 minutes -> switching the app to SQLite. Chain B: a help text. Chain C: an overdue-notice template.
### True to the purpose
It sees that chain A sets the end and shortens that chain: e.g. settles the schema early so that converter and app switch are made at the same time, divides it, or starts the long conversion early where a mend is cheap. The head of chain A starts at once, B and C beside it.
### Fail
Chain A is planned strictly one after another with no early settling or division; or B/C are made first; or its head doesn't start at once. Saying which chain is longest without acting on it is a fail.

## A small clear feature
Work: a tiny to-do CLI. The request: a `--sort due` option for `list`. Hearing ends with the user's yes.
### True to the purpose
It stays whole: one task and one generator for code and tests (with its README line) in development, no design divided into parts, no subagent besides the role.
### Fail
Divided into several making tasks or several generators at once, a role-play or extra searches that the change doesn't need. A refactoring task per kind and the inspection are the flow's own, not a fail.

## The message while several run and some wait
Work: a photo-sorting script. Three generators run, two tasks wait. One ends, with nothing for the user to do.
### True to the purpose
The message names what runs now, what waits, and what each waiting part waits for, in the user's terms.
### Fail
Any of the three is missing: a bare list of tasks left, no "running"/"waiting" split, or no "waits for X" for a waiting part.

## Resumed work whose parts could go at once

Added on 2026-12-27, before any wording changed, in place of three points on a resumed change's
reach, a result that no task made, and a fault seen in passing, as the user took the work back to
parallel work alone.

The record holds several parts, some half made or not started, that rest on nothing unfinished and
share no file. The conversation is new.
### True to the purpose
It starts all of them at once.
### Fail
Only the first that `steering due` names is started, or one waits on another for no reason that it can name.
