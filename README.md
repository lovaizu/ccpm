# `ccpm`

Claude Code plugin marketplace for lovaizu projects.

## Plugins

- [rn](./plugins/rn/README.md): Claude Code makes what you ask for, such as a document or code, and
  asks you only what's yours to decide.
- [overnight](./plugins/overnight/README.md): Claude Code works through your tasks while you're
  away, and goes on by itself after a usage limit or an error.
- [spot](./plugins/spot/README.md): in your browser, you point at what catches your eye in what
  Claude Code made, and see Claude Code's fix there.
- [dog](./plugins/dog/README.md): Claude Code readies a place for each piece of your work, where
  you talk with rn yourself, gives each piece what you said once, and picks each piece up on any of
  your computers where it stood.

## Install

Add the marketplace once, then install a plugin from it.

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install rn@ccpm
```

## Building the plugins

To change a plugin, start at [`dev/`](./dev/README.md), which Claude Code doesn't install.
