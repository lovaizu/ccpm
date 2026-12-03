The top of the repository holds many files of the checks, and the user wants as few files there as can be. What one plugin alone needs belongs to that plugin's folder in dev/, and what all of dev/ and plugins/ share for their checks belongs in one folder, dev/checks/, flat, with no subfolders.

The top should hold only what the repository's users and GitHub read (README.md, LICENSE, .gitignore, .github/, .claude-plugin/, .claude/), and what a tool reads from the top alone: lefthook.yml, which setup.sh of lovaizu/repofiles puts, and lefthook-repo.yml and .vale.ini, which hold what ccpm changes of lovaizu/repofiles' checks, with .vale/ and .config/mise/conf.d/repofiles.toml.

Into dev/checks/:
- each file of dev/scripts/: the scripts that run the checks, and its package.json and package-lock.json (Claude Code and Mermaid's parser), so that dev/scripts/ is gone;
- package.json and bun.lock of the top (the TypeScript checks' tools and the workspace of dev/spot); a Bun workspace of dev/checks/package.json reaches dev/spot as "../spot", as a try showed;
- tsconfig.json, tsconfig.bun.json, oxlint.config.ts, .oxfmtrc.json, knip.ts, .jscpd.json; oxlint, oxfmt, knip and jscpd each take their settings' path by -c;
- pyproject.toml and uv.lock, the Python tools.

Into dev/spot/: tsconfig.page.json, tsconfig.tests.json, and bunfig.toml, which serve spot alone.

mise.toml and mise.lock leave the top too, where mise still finds them when lefthook runs `mise exec` from the top, such as .config/mise/.

Where two lists of tools of one kind meet in dev/checks/, such as two package.json, keep one list and one lock where the tools allow it, else say why not.

Every check runs as before and checks the same files: before each push by lefthook, in the workflows Tests, Lint and nightly, and by the commands of dev/README.md. Each place that names a moved file follows it: the workflows, lefthook-repo.yml, .gitignore, dev/README.md, the directory structure and paths of .claude/rules/plugin-development.md and .claude/rules/dev.md, the comments of the moved files, and any other. Each moved file's comment says only what it holds for all, or for spot.
