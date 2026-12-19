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

TODO(rn@ccpm): the two bullets before this mark and the next section describe the CI that task 002 builds in
`.github/workflows/tests.yml`, `dev/checks/tests.sh`, and `dev/checks/python/pyproject.toml`. Remove
this mark when it's built.

### CI runs the tests of the plugins a push reaches

Of a push, a developer waits for the tests of the plugins their change reaches, not for spot's
tests after a change to pair, which take about three minutes. Everything is still run each night.
`check.sh` and the `dist` job take seconds, so they run whole on every push, and only `tests.sh` and
the install of Chromium for spot's E2E test vary with the push.

#### Where each decision lies

| Place | The one decision it holds |
| --- | --- |
| `changes` job of [tests.yml](../.github/workflows/tests.yml) | Which plugins a push reaches, and what the push is compared against. |
| `check` job of tests.yml | That each Python runs `check.sh` whole and the tests of the reached plugins only, and that Chromium installs only where spot is reached. |
| `tests` job of tests.yml | What main requires: every job passed. It stays as it is. |
| [tests.sh](checks/tests.sh) | How to run the tests of one plugin and count its coverage, and that no name means every plugin. |
| [pyproject.toml](checks/python/pyproject.toml) | The bar, 100%, and which folder's files count. |
| [nightly.yml](../.github/workflows/nightly.yml) | That everything runs each night. It stays as it is and calls `tests.sh` with no name. |

The `changes` job holds the reach in one filter of
[dorny/paths-filter](https://github.com/dorny/paths-filter) (MIT), so that a plugin that joins or a
dependency that changes is one edit in one place:

| Plugin | Reached by a change under |
| --- | --- |
| overnight | `dev/overnight/**`, `plugins/overnight/**` |
| rn | `dev/rn/**`, `plugins/rn/**` |
| pair | `dev/pair/**`, `plugins/pair/**`, and whatever reaches rn, as pair depends on rn in its `plugin.json` |
| spot | `dev/spot/**`, `plugins/spot/**` |
| every plugin | `dev/checks/**`, `.github/workflows/**`, `lefthook*.yml`, `.config/**`, which set how every test runs |

A path that reaches no plugin, such as the top README, runs no tests. A reach that the filter
misses shows at the night's run, so the filter is the one place to mend it.

#### Handoffs

1. A push gives the filter the files it changed. On a branch they're the files changed since it
   left main, and on main those since the commit before the push, which paths-filter does by
   default. They're not the files since the previous push: a newer push cancels the older run
   (`concurrency` in tests.yml), so the older push's tests may never have finished, and comparing
   with it would drop them.
2. The `changes` job gives the `check` job `plugins`, the JSON array of the plugins reached, such as
   `["pair","rn"]`, which is paths-filter's `changes` output. Each shared path lies in the filter of
   each plugin, so that the array names each plugin and carries no separate value for all.
   `[]` means none.
3. The `check` job gives `tests.sh` the names as its arguments, joined by a space:
   `sh dev/checks/tests.sh [overnight|pair|rn|spot ...]`. No name runs every plugin, and a name
   that isn't a plugin stops it with a nonzero exit before any test runs. The job calls it only
   where the array isn't `[]`, as an empty argument list would run everything.
4. `tests.sh` runs the tests of each name and reports coverage for each Python plugin by
   `coverage report --include="plugins/<name>/*"`, each at the bar of pyproject.toml. overnight,
   pair, and rn hold pytest tests alone, run by one pytest of their folders, and spot holds bun unit
   tests and the Playwright E2E test alone. Where only spot is named, neither pytest nor the coverage
   report runs, as they'd have no data.
5. A failed `changes` job leaves the `check` job skipped, which the `tests` job counts as a failure,
   so that a push whose reach isn't known is never green.

One `check` job per Python stays, not one job per plugin, since a job per plugin would install the
tools and run `check.sh` again for each. A job per plugin may come later with #265, which this work
leaves out.

#### Test cases

The CI is checked by what its own jobs show, as no test code can run a workflow, and `tests.sh` by
running it with arguments. The agreed testing has no property tests, as no input of a user reaches
it, and no trace script, as no key result names its parts.

E2E cases, on this pull request's CI at the end of development and tests, with each trial push
reverted once checked:

| Case | Given | When | Then |
| --- | --- | --- | --- |
| pair alone | A branch from main | A push changes a file under `plugins/pair` only | The job list shows pair's tests on each Python, and no spot test and no Chromium install. `tests` passes. |
| rn reaches pair | The preceding branch | A push changes a file under `plugins/rn` | The job list shows rn's and pair's tests, and no spot test. `tests` passes. |
| the whole night | The same branch | `nightly.yml` is started by hand | Every plugin's tests run, and each plugin's coverage passes at 100% in the same run. |

Integration cases, on the same CI:

| Case | Given | When | Then |
| --- | --- | --- | --- |
| compared with main | A first push changed spot, and the run it started was cancelled | A second push changes pair | The second run tests spot and pair. |
| a shared file | The push that changes `tests.yml` | It runs | Every plugin's tests run, as a file under `.github/workflows/` reaches all. |
| nothing reached | A push changes only the top README | It runs | `check.sh` and `dist` run, no test runs, and `tests` passes. |
| reach unknown | A push makes the `changes` job fail | It runs | The `check` job is skipped, and `tests` fails. |

Unit cases of `tests.sh`, run from the top of the repository:

| Case | Given | When | Then |
| --- | --- | --- | --- |
| one Python plugin | A clean tree | `tests.sh pair` | Only `dev/pair/tests` runs, coverage reports `plugins/pair` alone, and the exit is 0. |
| only spot | A clean tree | `tests.sh spot` | The bun tests and the E2E test run, pytest and the coverage report don't, and the exit is 0. |
| two plugins | A clean tree | `tests.sh rn pair` | One pytest runs both folders, coverage reports each plugin, and the exit is 0. |
| every plugin | A clean tree | `tests.sh` | The four plugins run, as the whole run does today. |
| unknown name | A clean tree | `tests.sh pairs` | The exit is nonzero, it names `pairs`, and no test runs. |
| a line left unrun | A plugin has a line that only another plugin's tests run | `tests.sh` with that plugin's name | Its coverage fails and names the line, whatever the others cover. |
| each plugin alone | A clean tree | `tests.sh overnight`, then each other plugin the same | Each exits 0, which shows that no plugin leans on another's tests for its 100%. |

#### Gaps

- Coverage per plugin: the steering names pyproject.toml as changed, but this design counts by
  `--include` in `tests.sh` and keeps `source` and `fail_under` as they are, so that only
  pyproject.toml's comments change. Whoever decided the aim confirms this.
- Two plugins in one pytest: the hook before a push runs each plugin's folder apart, as the plugins'
  conftest files mix up, but the whole run of `dev` works today. Whether a run of two folders works
  is open until the case "two plugins" runs, and the fix, if it fails, is one pytest per plugin and
  `coverage combine` over them.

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
- [pair](pair/): pair's architecture and tests.
- [Plugin development in ccpm](../.claude/rules/dev.md): the rules that every plugin of ccpm
  follows.
- [Plugin development guide](../.claude/rules/plugin-development.md): how a plugin's roles work
  together to make a work.
