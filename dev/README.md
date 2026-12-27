# Building the plugins

`dev/` is the folder of ccpm that holds what you need to build and check its plugins: each
plugin's tests, and the checks that run on every push. A plugin's product vision and architecture
strategy stand beside its README in `plugins/`, as `PRODUCT.md` and `ARCHITECTURE.md`.

`dev/` is for you when you change one of ccpm's plugins. With it, you know where each plugin's
design and tests lie, and you push only what passes the checks that run before each push.
Installing a plugin copies only its own folder, so nothing in `dev/` reaches its users' machines.

## Requirements

- [Git](https://git-scm.com/downloads): `git --version` shows it.
- macOS or Linux on an x64 or arm64 machine, for the tools of [the checks before each
  commit](https://github.com/lovaizu/repofiles#requirements): `uname -sm` shows it.
- Where mise is missing, [curl](https://curl.se/download.html): `curl --version` shows it.
- On Linux where Chromium's system libraries are missing, apt, and `sudo` or root:
  `apt-get --version` shows apt, and `sudo true` ends with no error where you may use `sudo`, or
  `id -u` prints `0` for root.

## Installation

From the top of a clone or worktree of ccpm:

```console
sh setup.sh
```

[setup.sh](../setup.sh) installs what the worktree lacks for every check and test, and turns on the
git hooks. Once all is ready, it prints `setup.sh: this worktree is ready for every check and test.`
Where your shell doesn't yet find mise or the worktree's tools, such as `bun`, it then prints the
line to add to your shell's settings. From then on, the checks run before each commit and each push.

## Walkthrough

At the end, you know whether your working tree passes the checks that run before a push.

From the top of the repository, run the pre-push hook by itself, without pushing. With `--force`, it
runs even if the branch has nothing new to push:

```console
mise exec lefthook -- lefthook run pre-push --force
```

The last lines say that the tree passes:

```console
summary: (done in 49.74 seconds)
✔️ check (47.74 seconds)
✔️ changed tests (2.01 seconds)
```

Where a check fails, it prints what it found, and the same failure stops a push.

To run all the tests of overnight, rn, or dog, name the plugin, such as overnight:

```console
mise exec uv -- uv run --project dev/checks/python --locked sh dev/checks/tests.sh overnight
```

[spot's tests](spot/tests/README.md) have commands of their own.

## How it works

The checks split by how long they take. A push waits only for the quick checks and a few tests, and
main still takes only what passed every test that the change reaches.

- Before each commit, the hooks of [lovaizu/repofiles](https://github.com/lovaizu/repofiles) check
  the English and the links of the Markdown files you stage.
- Before each push, the hook of [lefthook-repo.yml](../lefthook-repo.yml) runs
  [check.sh](checks/check.sh), which holds the checks that take seconds, such as those of lint and
  types. The hook also runs a few unit tests: the Python test files that your branch itself changed,
  and spot's tests of the code that it changed. If you change Python code without its test file, no
  test of that code runs here. CI runs the rest.
- On each push, CI runs `check.sh` and, by [tests.sh](checks/tests.sh), every test of the plugins
  that the push reaches, as [tests.yml](../.github/workflows/tests.yml) lists. main takes a pull
  request only once CI passes.
- Each night, [CI runs everything](../.github/workflows/nightly.yml) on main and on each open pull
  request's branch, so that what a push left unrun is still checked within a day.

## Documentation

- [rn](rn/): rn's tests. rn also has a
  [product vision](../plugins/rn/PRODUCT.md) and an
  [architecture strategy](../plugins/rn/ARCHITECTURE.md).
- [overnight](overnight/): overnight's tests.
- [spot](spot/): spot's page source and tests. spot also has a
  [product vision](../plugins/spot/PRODUCT.md) and an
  [architecture strategy](../plugins/spot/ARCHITECTURE.md).
- [dog](dog/): dog's tests. dog also has a
  [product vision](../plugins/dog/PRODUCT.md) and an
  [architecture strategy](../plugins/dog/ARCHITECTURE.md).
- [Plugin development in ccpm](../.claude/rules/dev.md): the rules that every plugin of ccpm
  follows.
- [Plugin development guide](../.claude/rules/plugin-development.md): how a plugin's roles work
  together to make a work.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.
- [License](../LICENSE): MIT.
