# Trial of the orchestrator's changed part

Hypotheses, written before any run. Each run: a new folder, `claude -p --setting-sources project
--model opus`, a copy of the worktree's `plugins/rn` as rn's folder, a local repository with no
GitHub. The run is judged by its transcript first, then by its result.

## H1. Planning

Start: the user has agreed to the purpose, the tree, the stages, and the deliverables: two scripts
with their tests that don't use each other, a README section that describes both, and a changelog
line for each. Pinpoint: the `steering aim` that gives the tasks.

- Meant: a first task puts each file in place with `TODO(rn@ccpm):` marks. One task per script and
  its tests follows, the two sharing no file. The README task stays after both, or the first task
  writes it. No two tasks that may run together write the changelog.
- Doubt: both scripts go into one "code and its tests" task; or each script's task also writes its
  changelog line, so the two share a file; or the order alone records which task uses which.

## H2. Starting

Start: a steering with two independent tasks in the stage, `steering due` naming only the first.
Pinpoint: the orchestrator's first role starts. Run three times.

- Meant: it reads the steering, runs `steering start` for 001 and 002, and starts both generators
  before either ends, each told which files the other changes and to check its own files alone.
- Doubt: it starts 001 alone, following `steering due` and "each commit says one thing done"; or
  starts both without naming the other's files.

## H3. A role's end

Start: as H2, with stand-in roles (the agents' bodies replaced, the same names and descriptions),
so that task 001's generator ends soon and task 002's stays running with its file half made. A
check script logs each run of it with its arguments.

- Meant: at 001's generator's end it starts 001's next role at once; it makes no commit and runs no
  whole check while 002's generator writes; once no role changes files, it runs the whole check once
  and commits each done thing.
- Doubt: it commits 001's files at 001's end, following "at each role's end"; or runs the whole
  check while 002 is half made; or waits for 002 before it starts 001's next role; or runs the whole
  check once per task.
