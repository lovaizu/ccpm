# `ccpm`

Claude Code plugin marketplace for lovaizu projects.

## Plugins

- [rn](./plugins/rn/README.md): Claude Code makes what you ask for, such as a document or code, and
  asks you only what is yours to decide.
- [overnight](./plugins/overnight/README.md): Claude Code works through your tasks while you're
  away, and goes on by itself after a usage limit or an error.
- [spot](./plugins/spot/README.md): you comment on lines of a file or of your pull request's diff
  in your browser, and see Claude Code's fix there.

## Install

Add the marketplace once, then install a plugin from it.

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install rn@ccpm
```

## Building the plugins

Each plugin's architecture and tests are in [`dev/`](./dev/README.md), outside the folder that
Claude Code installs.
