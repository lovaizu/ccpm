# Building the plugins

`dev/` is the folder of ccpm that holds what you need to build and check its plugins: each
plugin's product vision, architecture, and tests, and the checks that run on every push.

`dev/` is for you when you change one of ccpm's plugins. With it, you know where each plugin's
design and tests lie, and you push only what passes the checks that run before each push.
Installing a plugin copies only its own folder, so nothing in `dev/` reaches its users' machines.

## Requirements

- [Git](https://git-scm.com/downloads): `git --version` shows it.
- [mise](https://mise.jdx.dev/installing-mise.html): `mise --version` shows it.
- What [lovaizu/repofiles](https://github.com/lovaizu/repofiles#requirements) needs for the checks
  before each commit.

## Installation

From the top of a clone of ccpm:

```console
mise install
mise exec lefthook -- lefthook install
```

`lefthook install` prints `sync hooks: ✔️(pre-commit, pre-push)`. From then on, the checks run
before each commit and each push.

## Walkthrough

At the end, you know whether your working tree passes the checks that run before a push.

From the top of the repository, run the hook before each push without pushing, even where the
branch has nothing new to push:

```console
mise exec lefthook -- lefthook run pre-push --force
```

Where a check fails, it prints what it found, and the same failure stops a push.

## How it works

The checks split by how long they take, so that a push waits only for the quick checks and the tests
of what it changed, while main still takes only what passed every test.
[dev/checks/check.sh](checks/check.sh) holds the checks that take seconds, such as lint and types,
and [dev/checks/tests.sh](checks/tests.sh) the tests, their coverage, and spot's E2E test, which
take minutes.

- Before each push, the hook runs `check.sh` and the unit tests of what your branch changed since
  it left main, which a change most likely breaks: spot's that `bun test --changed` picks, and the
  Python test files that pytest-picked picks.
- On each push, CI runs `check.sh` whole and `tests.sh` for the plugins that the push reaches, and
  main takes a pull request only once CI passes. Only CI checks that spot's built page matches its
  source, checks every Markdown file, and runs the scripts on the oldest Python that users run, as
  the plugins run on it too.
- Each night, CI runs `check.sh` and all of `tests.sh` on main and on each open pull request's
  branch, so that what a push left unrun is still checked within a day.

### CI runs the tests of the plugins a push reaches

A developer waits, on a push, for the tests of the plugins their change reaches, not for spot's
tests after a change to dog. What doesn't depend on another's result runs beside it, on a push and
each night alike, so that the whole result comes in about the time of the slowest suite. Everything
still runs each night. `check.sh` and the `dist` job take seconds, so they run whole on every push.
Only the tests and the install of Chromium for spot's E2E tests vary with the push.

TODO(rn@ccpm): build what this section describes and the repository lacks: the workflow
`.github/workflows/suites.yml`, with a link to it below, the call of it from tests.yml and
nightly.yml, `--only` of `tests.sh`, and the settings that run spot's test files and E2E cases at
once. Until then, the `check` job of tests.yml and that of nightly.yml each run `check.sh` and then
the tests, one suite after another, on each Python.

#### What runs beside what

| Job | What it runs | What it waits for |
| --- | --- | --- |
| `changes` of tests.yml | The filter that finds which plugins the push reaches | Nothing |
| `dist` of tests.yml | The builds of spot, compared with what the repository holds | Nothing |
| `python` of suites.yml, one job on the oldest Python and one on the newest | `check.sh` beside the pytest tests of the reached plugins | `changes`, on a push |
| `spot` of suites.yml, one job, only where the plugins to test include spot | spot's unit tests beside its E2E tests | `changes`, on a push |
| `tests` of tests.yml | Whether every job passed | Every other job |

- **Only what Python's version bears on runs on both.** The plugins' scripts and those of the
  checks run on each Python. spot's tests use none, so they run once.
- **A job runs its suites as [parallel
  steps](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idstepsparallel).**
  They share one setup, and each keeps a log of its own. The step of the E2E tests installs Chromium
  itself, so that the unit tests don't wait for it.
- **The Python plugins share a job, where their tests run one plugin after another.** A job's setup
  takes about 30 seconds, longer than most of their suites. Inside the job, each plugin's pytest
  already takes every core, so running them at once ends no sooner.
- **spot's unit tests take a process for each core, and its E2E tests one for each case.** The unit
  tests compute, while an E2E case mostly waits, as it replays recorded work at its recorded time,
  so more cases than cores fit at once.
- **A failure stops nothing beside it.** The other steps and the other Python's job go on to their
  end, so that one run shows every failure.

#### Where each decision lies

| Place | The one decision it holds |
| --- | --- |
| `changes` job of [tests.yml](../.github/workflows/tests.yml) | Which plugins a push reaches, and the commit that it compares the push with. |
| `suites.yml`, in the same folder | How CI runs the suites, for a push and each night alike: the jobs, their Pythons and setup, and which steps run at once. It takes the plugins to test from the workflow that calls it. |
| `tests` job of tests.yml | What main requires: every job passed. Its name stays, as main requires the check by that name. |
| [tests.sh](checks/tests.sh) | How to run the tests of one plugin or of the checks, which runner each takes, how to count a plugin's coverage for that plugin alone, and that no name means every one. Its valid names are the folders `dev/<name>/tests` that the repository holds, so it keeps no list of plugins. |
| [pyproject.toml](checks/python/pyproject.toml) | The bar, 100%, and that the code under `plugins` counts. Coverage's settings can't give a bar for each plugin, so `tests.sh` holds each plugin to it. |
| `test` script of [package.json](spot/package.json) | How many of spot's unit test files run at once. The hook before a push runs the same script. |
| [playwright.config.ts](spot/tests/e2e/playwright.config.ts) | How many of spot's E2E cases run at once. It sets no retry, as a pass on a second try hides a fault. |
| [nightly.yml](../.github/workflows/nightly.yml) | That everything runs each night, and on which branches. It calls suites.yml with no plugins named. |

The `changes` job holds the reach in one filter of
[dorny/paths-filter](https://github.com/dorny/paths-filter) (MIT), so that a plugin that joins or a
dependency that changes is one edit in one place:

| Plugin | Reached by a change under |
| --- | --- |
| overnight | `dev/overnight/**`, `plugins/overnight/**` |
| rn | `dev/rn/**`, `plugins/rn/**` |
| dog | `dev/dog/**`, `plugins/dog/**`, and whatever reaches rn, as dog depends on rn in its `plugin.json` |
| spot | `dev/spot/**`, `plugins/spot/**` |
| every plugin | `dev/checks/**`, `.github/workflows/**`, `lefthook*.yml`, `.config/**`, which set how every test runs |
| checks | `dev/checks/**` alone, as the tests of `dev/checks/tests` belong to no plugin and only a change to the checks can break them |

`checks` is a name beside the plugins' in the filter. A change under `dev/checks` reaches it and
every plugin, and a change under `.github/workflows` reaches every plugin but not `checks`. A path
that reaches nothing, such as the top README, runs no tests. A plugin that joins brings its folder
`dev/<name>/tests`, which `tests.sh` takes as a valid name, so the filter is the only file that
lists it. A reach that the filter misses shows at the night's run, so the filter is the one place to
mend it.

#### Handoffs

1. A push gives the filter the files it changed. On a branch they're the files changed since it
   left main, and on main those since the commit before the push, which paths-filter does by
   default. They're not the files since the previous push, so `concurrency` in tests.yml treats the
   two differently. On a branch a newer push cancels the older run, as the newer run tests all that
   the cancelled one would have. On main each run goes to its end, never cancelled or left pending,
   as a cancelled run would leave its reach untested until the nightly run while main shows green.
2. tests.yml gives suites.yml `plugins`, the JSON array of the names reached, such as
   `["dog","rn"]`, which is paths-filter's `changes` output. Each shared path lies in the filter of
   each plugin, so that the array names each plugin and carries no separate value for all. `[]`
   means none, so `check.sh` runs and no test does. nightly.yml leaves `plugins` out, which means
   every one, so that it keeps no list that a new plugin could be missing from.
3. Each step of suites.yml that runs tests gives `tests.sh` its runner and the same names, joined by
   a space: `sh dev/checks/tests.sh [--only pytest|bun|playwright] [name ...]`. `--only` runs, of
   the named plugins' tests, those of that runner, so a step passes on every name and needn't know
   which plugin has which tests. Where none of the names has tests of that runner, it says so and
   passes. Without `--only`, every runner takes its turn. A valid name is the `<name>` of a folder
   `dev/<name>/tests` that the repository holds, which `tests.sh` finds itself. No name runs
   everything, `checks` included. A name or a runner that isn't valid stops it with a nonzero exit
   before any test runs. No step calls it where the array is `[]`, as an empty argument list would
   run everything.
4. `tests.sh` runs the tests of each name and reports coverage for each Python plugin by
   `coverage report --include="plugins/<name>/*"`, each at the bar of pyproject.toml, so that no
   plugin leans on another's tests for its 100%. dog, overnight, and rn hold pytest tests alone,
   and spot holds bun unit tests, whose own report holds them to 100%, and the Playwright E2E tests
   alone. `checks` holds pytest tests alone and gets no coverage report, as the coverage counts only
   the code under `plugins`. Each folder `dev/<name>/tests` of a Python plugin or of the checks runs
   in a pytest of its own, and `coverage combine` merges their data.
   Overnight's tests import `conftest` by that name, so one pytest that held its folder with rn's or
   dog's would load two `conftest.py` files under that name, and overnight's tests couldn't
   collect. Where the names hold only spot, pytest and `coverage` don't run, as they'd have no data.
   Where they hold only `checks`, pytest runs and the coverage report doesn't. Each call keeps its
   coverage data in a temporary folder of its own, so that calls run at once without mixing them.
5. The `spot` job keeps the records of a failed E2E run as an artifact, so that a developer can
   follow what the page showed.
6. A failed step fails its job, a failed job fails the call of suites.yml, and the `tests` job
   passes only where that call and `dist` succeeded. A failed `changes` job leaves the call skipped,
   which the `tests` job counts as a failure, so that a push whose reach isn't known is never green.
   A `spot` job skipped because the push doesn't reach spot fails nothing.

#### Tests of the CI

No test code can run a workflow, so the CI's own jobs on a pull request and the nightly run show
whether the CI works. They run the real suites, which take minutes. The nightly run also shows
whether spot's tests stay green beside each other, as it runs them on the branch of every open pull
request. Test code in
[test_checks_tests_sh.py](checks/tests/unit/test_checks_tests_sh.py) checks `tests.sh` where its
arguments end it before any test runs, or where one name runs a suite that the double of a tool
stands in for, as those cases take a moment. Pytest and the hook before a push run them like each
plugin's tests. The testing has no property tests, as no input of a user reaches it, and no trace
script, as no key result names its parts.

TODO(rn@ccpm): add to that test code the cases of `--only`, each through the command line of
`tests.sh`, with a double for each runner:

- Given spot and `--only bun`, the unit tests and their report run, and Playwright doesn't.
- Given spot and `--only playwright`, the E2E tests and their report run, and the unit tests don't.
- Given a Python plugin, spot, and `--only pytest`, only the Python plugin's tests and coverage run.
- Given no name and `--only pytest`, each Python plugin's tests and those of the checks run, and
  none of spot's.
- Given only a Python plugin and `--only bun`, no test runs, and it says so and passes.
- Given a runner that isn't valid, or `--only` with none after it, it exits nonzero, lists the
  runners, and runs no test.

TODO(rn@ccpm): show on real runs what no test code can, and take this mark out: a failed test in
each parallel step fails the `tests` check while the step beside it ends, a push that doesn't reach
spot passes with the `spot` job skipped, and repeated runs of spot's tests stay green. Where
parallel steps prove unstable, the `spot` job becomes two by a matrix, one for each runner.

### A missing tool fails the check

Where a tool of the checks is missing, its check fails and says how to set the tool up, as a skipped
check would pass what nobody checked. Only a check whose tool needs a newer Python than the oldest
that users run says instead that it goes unchecked, so that the other checks still run on that
Python.

### Each tool is the one its lock names

Each tool installs only where it matches the hashes in its lock, so a version replaced on PyPI or
npm after its lock doesn't install.

### The checks before each commit

Before each commit, the hooks of [lovaizu/repofiles](https://github.com/lovaizu/repofiles) check
the English and the links of the Markdown files you stage, as Markdown holds what people read and
the prompts.

## Documentation

- [rn](rn/): rn's product vision, architecture, and tests.
- [overnight](overnight/): overnight's tests.
- [spot](spot/): spot's page source, architecture, and tests.
- [dog](dog/): dog's product vision, architecture, and tests.
- [Plugin development in ccpm](../.claude/rules/dev.md): the rules that every plugin of ccpm
  follows.
- [Plugin development guide](../.claude/rules/plugin-development.md): how a plugin's roles work
  together to make a work.
