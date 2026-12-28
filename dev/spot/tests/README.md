# spot's unit tests

## Report

The report serves one decision: whether every behavior of spot's code still holds, so that a
change can go out. The answer is yes where the cases meet the unit testing and code coverage rows of
spot's [test strategy](../../../plugins/spot/ARCHITECTURE.md#test-strategy).

A branch that no input reaches carries an `istanbul ignore` hint, at that branch alone, that says
why.

Run the tests and the report from the top of the repository, once
[setup.sh](../../README.md#installation) has made the worktree ready:

```console
export SPOT_COVERAGE="$(mktemp -d)"
bun run --cwd dev/spot test
bun dev/spot/tests/coverage/report.ts "$SPOT_COVERAGE"
```

To check that the cases don't lean on each other, run them in a shuffled order:

```console
bun run --cwd dev/spot test --randomize --seed=<seed>
```

## Records

Each run keeps its records in the folder that `SPOT_COVERAGE` names:

- `<process>-<id>.json`: what one process counted, which the report merges.
- `coverage-final.json`: the merge that the report counts each share from.
- `instrumented/`: each module with its counters, which the processes of the run share.

## Cases

Each case is a test in [unit/](unit/), in the folder of the part it checks and the file of the
module, named by its Given, When, and Then.

## Test doubles

Each double of something outside spot gives each result from a record of
what the real thing gave, kept in `recorded/` beside the double, and each record file names the
real thing it comes from and the steps that made it. A case whose Given names what the real thing
never gives, such as `gh` output that names no pull request, changes only that field of a record.
Where the Given names what no record can hold, such as a program that never answers or one missing
from the `PATH`, the double stands in for that alone.

Two doubles stand in for a part of spot, as only Vite's plugin serves a route's module:
`virtual:file-routes` in [router.test.ts](unit/page/router.test.ts), and the router in
[App.test.ts](unit/page/App.test.ts).

Where happy-dom, the browser that the page's tests run in, departs from the HTML standard on a
point that a case rests on, the case puts the standard's way back for that point alone, naming its
section.

The tests run the server, git, and the page's packages themselves, with no double. A
case mounts a part of the page as compiled by Solid's own JSX compiler, the one that the page's
build runs, by [unit/page/jsx.ts](unit/page/jsx.ts).
