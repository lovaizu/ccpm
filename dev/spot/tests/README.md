# Test implementation

## Report

The report serves one decision: whether every behavior of spot's code still holds, so that a
change can go out. Every case passes, and the cases run every line and branch of spot's server,
mod, scripts, and the page's `.ts` modules.

A branch that no input reaches carries an `istanbul ignore` hint, at that branch alone, that says
why.

Run the tests and the report from the top of the repository:

```console
(cd dev/checks/typescript && bun install --frozen-lockfile)
export SPOT_COVERAGE="$(mktemp -d)"
bun run --cwd dev/spot test
bun dev/spot/tests/coverage/report.ts "$SPOT_COVERAGE"
```

## Records

Each run keeps its records in the folder that `SPOT_COVERAGE` names:

- `<process>-<id>.json`: what one process counted, which the report merges.
- `coverage-final.json`: the merge that the report counts each share from.
- `instrumented/`: each module with its counters, which the processes of the run share.

## Checks of a run

Each case is a test in [unit/](unit/), in the folder of the part it checks and the file of the
module, named by its Given, When, and Then.

## Checks and judges

No case asks a judge. Each double of something outside spot gives each result from a record of
what the real thing gave, kept in `recorded/` beside the double, and each record file names the
real thing it comes from and the steps that made it. A case whose Given names what the real thing
never gives, such as `gh` output that names no pull request, changes only that field of a record.
Where the Given names what no record can hold, such as a program that never answers or one missing
from the `PATH`, the double stands in for that alone.

One double stands in for a part of spot: `virtual:file-routes` in
[router.test.ts](unit/page/router.test.ts), as only Vite's plugin serves a route's module.

Where happy-dom, the browser that the page's tests run in, departs from the HTML standard on a
point that a case rests on, the case puts the standard's way back for that point alone, naming its
section.

The tests run the server, the scripts, git, and the page's packages themselves, with no double. A
case mounts a part of the page as compiled by Solid's own JSX compiler, the one that the page's
build runs, by [unit/page/jsx.ts](unit/page/jsx.ts).

## Stages

1. One module, `server/probe.ts`: its case passed, and the report counted it.
2. Each part in turn, the server, the scripts, the mod, and the page: each case passed.
3. Every case three times, each in a shuffled order, by `bun run test --randomize` with the seeds
   11, 22, and 33: each case passed every time.
4. The same three orders with the files in a process for each core: each case passed every time, so
   the files don't lean on each other.
