# Building the plugins

Each plugin's product vision and architecture live here. Installing a plugin
copies only its own folder, so nothing here reaches its users' machines.

Each plugin is built as [the rules of plugin development](../.claude/rules/dev.md) say, by
[the plugin guide](../.claude/rules/plugin-development.md) where its roles work together to make a
work.

- [rn](./rn/)
- [overnight](./overnight/)
- [spot](./spot/)
- [pair](./pair/)

## The checks on every push

CI runs these checks on every push:

- the linter, the formatter, and the type checker of the plugins' code and the checks' own
- the checks of the code's design: copied code, import cycles, code that nothing uses, and a
  function more complex than one reading can follow
- each best practice against its schema
- the style of every figure
- Mermaid's parse of every diagram in the Markdown files
- Claude Code's check of every manifest
- that each plugin works from its own folder, uses another plugin only through `dependencies`, and
  carries its LICENSE, by `dev/checks/scripts/standalone.py`
- each plugin's unit tests, and that they run every line and branch of the plugins' code
- spot's E2E test, which plays the golden path of spot's README, a question with no file open, the
  review of a pull request's diff in PR mode, and a drag of the lane of threads' border on its real
  server and page in Chromium
- the checks of the TypeScript and JavaScript in `dev/` and `plugins/`, set in the files of
  `dev/checks/typescript/`:
  - import cycles and a function more complex than one reading can follow, and, in spot's page, the
    rules of Solid 2 and each layer importing only from the layers below it, by Oxlint
  - the format, by oxfmt
  - the types, by Bun, and the types of each mod, by Claude Code's check of the manifests
  - code that nothing uses, by knip
  - copied code, by jscpd

Each night, CI runs the checks again on the oldest Python and the newest, of `main` and of each
branch an open pull request comes from.

CI alone also checks on every push that `plugins/spot/dist` holds what spot's page builds from its
source after a clean install, as users run the page from that folder. The check before each push
leaves this build out, so that a push takes no longer. Where the folder differs, the message of the
failure names [the steps that build the page and commit it](spot/README.md).

Run the checks from the top of the repository:

```console
mise install
uv sync --locked --project dev/checks/python
for tools in typescript claude-code mermaid; do bun install --cwd dev/checks/$tools --frozen-lockfile; done
node dev/checks/claude-code/node_modules/@anthropic-ai/claude-code/install.cjs
(cd dev/spot && node_modules/.bin/playwright install chromium)
PATH="$PWD/dev/checks/claude-code/node_modules/.bin:$PATH" uv run --project dev/checks/python sh dev/checks/check.sh
```

`mise install` sets up uv, Node.js, and [Bun](https://bun.sh) at the versions of
`.config/mise/config.toml`, with [mise](https://mise.jdx.dev). `uv sync --locked` sets up the tools
of `dev/checks/python/pyproject.toml`'s `dev` group in `dev/checks/python/.venv`, with
[uv](https://docs.astral.sh/uv/). Run the checks there. `bun install --frozen-lockfile` sets up the
tools of each folder of `dev/checks/` from its `bun.lock`: the tools of the TypeScript checks and
spot's page in `typescript/`, Claude Code in `claude-code/`, and Mermaid's parser in `mermaid/`.
`install.cjs` links Claude Code's binary. Without them, the checks of the manifests, of the
diagrams, and of the TypeScript fail and say how to set them up, as a skipped check would pass what
nobody checked. `playwright install chromium` downloads the Chromium of the Playwright in
`dev/checks/typescript/bun.lock`, which spot's E2E test runs. Without it, the test fails, and
Playwright says how to download it.

Each tool the checks install must match the hashes of the files in its lock, so a version replaced
on PyPI or npm after the lock doesn't install. uv, Node.js, and Bun come from
`.config/mise/mise.lock`, and the Python tools from `dev/checks/python/uv.lock`. `uv lock --project
dev/checks/python` makes that file from `dev/checks/python/pyproject.toml`, with each tool at the
newest version that runs on each Python. The TypeScript checks' tools, Claude Code, and Mermaid's
parser each come from the `bun.lock` of their folder of `dev/checks/`.

## Before each commit and each push

Before each commit, lefthook checks the English of the Markdown files staged by
[lovaizu/repofiles](https://github.com/lovaizu/repofiles), at the version that `lefthook.yml`
names. Markdown holds what people read and the prompts. The workflow Lint checks every Markdown
file the same way. Before Claude Code runs a `gh issue`
or `gh pr` command, a hook of `.claude/settings.json` checks its title and body. `setup.sh` of
lovaizu/repofiles puts these files, and `lefthook-repo.yml` and `.vale.ini` hold what ccpm
changes.

Before each push, lefthook sets up the packages of each `bun.lock` of `dev/checks/` and
Playwright's Chromium, runs `sh dev/checks/check.sh` once in the working tree, and stops the push on
a failure.

Turn the hooks on once in a clone with `lefthook install`. They need mise, which runs uv, Node.js,
and Bun of `.config/mise/config.toml`, and what [lovaizu/repofiles](https://github.com/lovaizu/repofiles#readme)
says it needs.
