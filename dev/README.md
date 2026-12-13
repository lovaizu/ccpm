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
- On each push, CI runs `check.sh` and `tests.sh`, and main takes a pull request only once CI
  passes. Only CI checks that spot's built page matches its source, checks every Markdown file, and
  runs the scripts on the oldest Python that users run, as the plugins run on it too.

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
