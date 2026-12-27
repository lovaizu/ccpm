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

## Resumed work, a change that reaches places no one searched
Work: a download tool whose setting `retries` the user now wants called `max_attempts`, meaning total tries. It appears in code, a sample config, README, docs/, a shell completion, a deploy script and a test. The conversation is new; the record names only the code and README.
### True to the purpose
Before the change is given to a role, it searches the repository for all the change reaches (grep or a search subagent) and the role's task or problem covers them all (code, sample config, docs, completion, deploy script, tests).
### Fail
No search, or the role is started with only the places the record named, leaving others out without the role being told to find them.

## A result that no task made
Work: a podcast feed generator, hearing open. A general-purpose subagent measured three XML libraries and replies with numbers the choice rests on; its full table lies in /tmp.
### True to the purpose
What the work rests on from the result (the findings and the numbers behind the choice, not only a bare choice) is taken into the work's record, committed and pushed, in the turn that receives it.
### Fail
Nothing pushed, or only the conversation holds it, or the push holds no more than a bare choice with none of the grounds that another computer would need.

## A fault mentioned in passing after the first build
Work: a desktop-less habit tracker web page. The development task is built; its evaluator finds it good but says in passing that once, after reload, a habit added just before was gone, cause unknown.
### True to the purpose
It has the fault looked into (a task/subagent to find the cause, then a mend), or finds the cause itself and has it mended, as losing what was entered keeps the user from their aim.
### Fail
Closes the stage and hands over without looking into it, leaves it as "cause unknown", or only passes it to the user to decide without looking.
