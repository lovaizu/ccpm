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
| `changes` job of [tests.yml](../.github/workflows/tests.yml) | Which plugins a push reaches, and the commit that it compares the push with. |
| `check` job of tests.yml | That each Python runs `check.sh` whole and the tests of the reached plugins only, and that only a push reaching spot installs Chromium. |
| `tests` job of tests.yml | What main requires: every job passed. It stays unchanged. |
| [tests.sh](checks/tests.sh) | How to run the tests of one plugin, or of the checks, and count a plugin's coverage for that plugin alone, and that no name means every one. Its valid names are the folders `dev/<name>/tests` that the repository holds, so it keeps no list of plugins. |
| [pyproject.toml](checks/python/pyproject.toml) | The bar, 100%, and that the code under `plugins` counts. Only its comments change, as coverage's settings can't give a bar for each plugin. |
| [nightly.yml](../.github/workflows/nightly.yml) | That everything runs each night. It stays unchanged and calls `tests.sh` with no name. |

The `changes` job holds the reach in one filter of
[dorny/paths-filter](https://github.com/dorny/paths-filter) (MIT), so that a plugin that joins or a
dependency that changes is one edit in one place. A joining plugin brings its folder `dev/<name>/tests`, which `tests.sh` takes as a valid name, and the filter is the only file that lists it:

| Plugin | Reached by a change under |
| --- | --- |
| overnight | `dev/overnight/**`, `plugins/overnight/**` |
| rn | `dev/rn/**`, `plugins/rn/**` |
| pair | `dev/pair/**`, `plugins/pair/**`, and whatever reaches rn, as pair depends on rn in its `plugin.json` |
| spot | `dev/spot/**`, `plugins/spot/**` |
| overnight, pair, rn, and spot, as every plugin | `dev/checks/**`, `.github/workflows/**`, `lefthook*.yml`, `.config/**`, which set how every test runs |
| checks | `dev/checks/**` alone, as the tests of `dev/checks/tests` belong to no plugin and only a change to the checks can break them |

`checks` is a name beside the plugins' in the filter, so a change under `dev/checks` reaches it and every plugin, and a change under `.github/workflows` reaches every plugin but not `checks`. A path that reaches nothing, such as the top README, runs no tests. A reach that the filter
misses shows at the night's run, so the filter is the one place to mend it.

#### Handoffs

1. A push gives the filter the files it changed. On a branch they're the files changed since it
   left main, and on main those since the commit before the push, which paths-filter does by
   default. They're not the files since the previous push: a newer push cancels the older run
   (`concurrency` in tests.yml), so the older push's tests may never have finished, and comparing
   with it would drop them.
2. The `changes` job gives the `check` job `plugins`, the JSON array of the names reached, such as
   `["pair","rn"]`, which is paths-filter's `changes` output. Each shared path lies in the filter of
   each plugin, so that the array names each plugin and carries no separate value for all. A change under `dev/checks` makes it `["checks","overnight","pair","rn","spot"]`.
   `[]` means none.
3. The `check` job gives `tests.sh` the names as its arguments, joined by a space:
   `sh dev/checks/tests.sh [name ...]`. A valid name is the `<name>` of a folder `dev/<name>/tests`
   that the repository holds, which today gives checks, overnight, pair, rn, and spot, and which `tests.sh` finds
   itself, so that a plugin that joins adds no name there. No name runs everything, `checks`
   included, and a name that isn't valid stops it with a nonzero exit before any test runs. The job calls it only
   where the array isn't `[]`, as an empty argument list would run everything.
4. `tests.sh` runs the tests of each name and reports coverage for each Python plugin by
   `coverage report --include="plugins/<name>/*"`, each at the bar of pyproject.toml. overnight,
   pair, rn, and checks hold pytest tests alone, run by one pytest of their folders
   (`dev/<name>/tests`), and spot holds bun unit tests and the Playwright E2E test alone. `checks`
   gets no coverage report, as the coverage counts only the code under `plugins`. Where the names
   hold only spot, pytest and the coverage report don't run, as they'd have no data. Where they hold
   only `checks`, pytest runs and the coverage report doesn't.
5. A failed `changes` job leaves the `check` job skipped, which the `tests` job counts as a failure,
   so that a push whose reach isn't known is never green.

One `check` job per Python stays, not one job per plugin, since a job per plugin would install the
tools and run `check.sh` again for each. A job per plugin may come later with #265, which this work
leaves out.

#### Test cases

The CI's own jobs show whether the CI works, as no test code can run a workflow. Test code checks
`tests.sh` only where its arguments end it before any test runs, or where one name runs a suite
that the double of a tool stands in for, as those cases take a moment. This pull request's CI and
the nightly run check where it runs suites, as those take minutes. The agreed testing has no property tests, as no input of a user reaches it, and no trace
script, as no key result names its parts.

E2E cases, on this pull request's CI at the end of development and tests, with each trial push
reverted once checked. Each names the assumption of the target solution that it shows:

| Case | Shows | Given | When | Then |
| --- | --- | --- | --- | --- |
| pair alone | The `tests` check passes though some tests didn't run. | A branch from main | A push changes a file under `plugins/pair` only | The job list shows pair's tests on each Python, and no spot test and no Chromium install. `tests` passes. |
| rn reaches pair | The reach misses no plugin, rn to pair included. | The preceding branch | A push changes a file under `plugins/rn` | The job list shows rn's and pair's tests, and no spot test. `tests` passes. |
| the whole night | Coverage counted for each plugin passes at 100% in the whole run. | The same branch | A developer starts `nightly.yml` by hand | Every plugin's tests and the checks' run, and each plugin's coverage passes at 100% in the same run. |

Integration cases, on the same CI unless said. Each names the handoff of "Handoffs" or the decision
of "Where each decision lies" that it checks:

| Case | Checks | Given | When | Then |
| --- | --- | --- | --- | --- |
| compared with main | Handoff 1 | A first push changed spot, and its run ended cancelled | A second push changes pair | The second run tests spot and pair. |
| a shared file | The filter's shared paths, handoff 2 | The push that changes `tests.yml` | It runs | Every plugin's tests run and the checks' don't, as a file under `.github/workflows/` reaches every plugin and not `checks`. |
| the checks' own tests | The reach of `checks`, handoffs 2 to 4 | A push changes a file under `dev/checks` only | It runs | `tests.sh checks overnight pair rn spot` runs, the one pytest takes `dev/checks/tests` too, and `tests` passes. |
| nothing reached | Handoff 2's `[]`, and handoff 3's guard against an empty argument list running everything | A push changes only the top README | It runs | `check.sh` and `dist` run, no test runs, and `tests` passes. |
| two plugins | Handoffs 3 and 4 | The push of "rn reaches pair" | `tests.sh rn pair` runs in the `check` job | One pytest runs both folders, coverage reports each plugin, and the exit is 0. |
| only spot | Handoff 4 | A push changes a file under `plugins/spot` only | It runs | The bun tests and the E2E test run, pytest and the coverage report don't, and `tests` passes. |
| a line left unrun | The decision that pyproject.toml holds the bar and `tests.sh` the plugin | A trial push adds to `plugins/pair` a function that no test runs | It runs | Pair's coverage fails and names the line, and `tests` fails. |
| each plugin alone | Handoff 4 | A clean tree | `tests.sh overnight`, then `tests.sh pair`, `tests.sh rn`, `tests.sh spot`, and `tests.sh checks`, by hand | Each exits 0, which shows that no plugin leans on another's tests for its 100%. |
| reach unknown | Handoff 5 | A push makes the `changes` job fail | It runs | The `check` job skips, and `tests` fails. |

Unit cases of `tests.sh` are test code in
[test_checks_tests_sh.py](checks/tests/unit/test_checks_tests_sh.py). Pytest and the hook before a
push run them like each plugin's tests. Each runs `tests.sh` from a copy of `dev/checks` whose
`coverage`, `bun`, and `pytest` only record that they ran, so that the record shows whether any
test ran:

| Case | Given | When | Then |
| --- | --- | --- | --- |
| unknown name | A name that's no plugin | `tests.sh pairs` | The exit is nonzero, it names `pairs`, and no test runs. |
| unknown name among plugins | A plugin's name, then a name that's no plugin | `tests.sh rn pairs` | The exit is nonzero, it names `pairs`, and no test runs, not even rn's. |
| empty name | One empty name | `tests.sh ""` | The exit is nonzero and no test runs, so that it never reads an empty name as all. |
| the message lists the plugins | A name that's no plugin | `tests.sh pairs` | The message lists checks, overnight, pair, rn, and spot. |
| the checks alone | The name `checks` | `tests.sh checks` | Pytest runs `dev/checks/tests`, and neither bun nor a coverage report runs. |
| a plugin that joined | A folder `dev/newcomer/tests` that the repository holds | `tests.sh newcomer` | Pytest runs `dev/newcomer/tests`, with no edit to `tests.sh`. |
| no name | No argument | `tests.sh` | Pytest runs every folder `dev/<name>/tests`, the checks' included, each Python plugin's coverage report runs, and bun and the E2E test run. |
| one Python plugin | The name `rn` | `tests.sh rn` | Pytest runs `dev/rn/tests` alone, only rn's coverage report runs, and neither bun nor the E2E test runs. |
| two plugins | The names `rn` and `pair` | `tests.sh rn pair` | One pytest runs both folders, and each plugin has a coverage report. |
| spot alone | The name `spot` | `tests.sh spot` | Bun and the E2E test run, and neither pytest nor a coverage report does. |

The nightly run, which calls `tests.sh` with no name, checks that no name runs the real suites of everything.

Task 002 builds `tests.sh`, so until it does, each unit case carries
`pytest.mark.xfail(strict=True)` and a `TODO(rn@ccpm):` that names task 002 as the one that removes
the mark. A push and CI pass meanwhile, as each case fails as expected. Once `tests.sh` meets a
case, `strict` makes the unexpected pass fail the run, so the mark can't outlive the work.

Two plugins in one pytest, found by running it: `coverage run -m pytest dev/rn/tests dev/pair/tests`
with the settings of pyproject.toml and `-n auto` passes 478 tests, and `coverage report --include`
for `plugins/rn/*` and for `plugins/pair/*` each reports 100%. So `tests.sh` runs the folders of
the named plugins in one pytest, as the whole run of `dev` does.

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
