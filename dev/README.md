# Building the plugins

`dev/` is the folder of ccpm that holds what you need to build and check its plugins: each
plugin's product vision, architecture, and tests, and the checks that run on every push.

`dev/` is for you when you change one of ccpm's plugins. With it, you know where each plugin's
design and tests lie, and you push only what passes the checks that CI runs. Installing a plugin
copies only its own folder, so nothing in `dev/` reaches its users' machines.

## Requirements

- [Git](https://git-scm.com/downloads): `git --version` shows it.
- [mise](https://mise.jdx.dev/installing-mise.html): `mise --version` shows it.
- What [lovaizu/repofiles](https://github.com/lovaizu/repofiles#requirements) needs for the checks
  before each commit.

## Installation

From the top of a clone of ccpm:

```console
mise install
mise exec -- lefthook install
```

`lefthook install` prints `sync hooks: ✔️(pre-commit, pre-push)`. From then on, the checks run
before each commit and each push.

## Walkthrough

At the end, you know whether your working tree passes the checks that CI runs on a push.

From the top of the repository, run the hook before each push without pushing, even where the
branch has nothing new to push:

```console
mise exec -- lefthook run pre-push --force
```

Where a check fails, it prints what it found, and the same failure stops a push.

## How it works

The hook before each push and CI run the same script, [dev/checks/check.sh](checks/check.sh), so
the checks you run before a push are the ones CI runs on it. Only CI checks that spot's built page
matches its source, and checks every Markdown file, as the hook before a push leaves them out.

### The checks on every push

`check.sh` holds each check with the reason for it. CI runs it on every push, on the oldest Python
that users run and on the newest, as the plugins run on each.

### A missing tool fails the check

Where a tool of the checks is missing, its check fails and says how to set the tool up, as a skipped
check would pass what nobody checked. Only a check whose tool needs a newer Python than the oldest
that users run says instead that it goes unchecked, so that the other checks still run on that
Python.

### Each tool is the one its lock names

Each tool installs only where it matches the hashes in its lock: `.config/mise/mise.lock` for the
tools that mise sets up, and the `uv.lock` and `bun.lock` files under `dev/checks/` for the rest. A
version replaced on PyPI or npm after its lock doesn't install.

### The checks before each commit

Before each commit, the hooks of [lovaizu/repofiles](https://github.com/lovaizu/repofiles) check
the English and the links of the Markdown files you stage, as Markdown holds what people read and
the prompts. Before Claude Code runs a `gh issue` or `gh pr` command, a hook checks its title and
body. lovaizu/repofiles puts these files, and `lefthook-repo.yml` and `.vale.ini` hold what ccpm
changes of them.

## Documentation

- [rn](rn/): rn's product vision, architecture, and tests.
- [overnight](overnight/): overnight's tests.
- [spot](spot/): spot's page source, architecture, and tests.
- [Plugin development in ccpm](../.claude/rules/dev.md): the rules that every plugin of ccpm follows.
- [Plugin development guide](../.claude/rules/plugin-development.md): how a plugin's roles work
  together to make a work.
