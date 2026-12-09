# `ccpm`

Claude Code plugin marketplace for lovaizu projects.

## Plugins

- [rn](./plugins/rn/README.md) makes what you ask for, such as a document, code, or a plugin, so
  that the people it's for can use it for what they're after, and asks you only the points that are
  yours.
- [overnight](./plugins/overnight/README.md) runs the pieces of work that you give it in Claude Code
  while you're away, up to three at once, and resumes each by itself after the usage limit or an
  error stops it.
- [spot](./plugins/spot/README.md) lets you give feedback on any file of your repository, or on the
  diff of your branch's pull request, at the very place it's about, from a page in your browser, talk
  it through in the same Claude Code session, and see each fix on the page as Claude Code makes it.

## Install

Add the marketplace once, then install a plugin from it.

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install rn@ccpm
```

## Building the plugins

Each plugin's architecture and tests are in [`dev/`](./dev/README.md), outside the folder that
Claude Code installs.
