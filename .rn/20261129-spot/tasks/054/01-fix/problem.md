dev/checks/ holds all its files flat, which the user finds hard to read. Split it into folders, each named by what it holds:

- check.sh, the entry of all the checks, stays at the top of dev/checks/.
- scripts/: the scripts of each check, such as standalone.py, figures.py, practices.py and findings.sh.
- typescript/: the TypeScript checks, with their tools' package.json and bun.lock (the workspace of dev/spot), tsconfig.json, tsconfig.bun.json, oxlint.config.ts, .oxfmtrc.json, knip.ts and .jscpd.json.
- python/: pyproject.toml and uv.lock, the Python tools.
- claude-code/: the Claude Code that checks the manifests, with its own package.json and lock, apart from the TypeScript tools.
- mermaid/: Mermaid's parser, with its own package.json and lock, and mermaid.sh and mermaid.mjs that call it.

Every check runs as before and checks the same files: before each push by lefthook, in the workflows Tests, Lint and nightly, and by the commands of dev/README.md. Each place that names a moved file follows it, the rules' directory structure and each README among them, and each comment says what its folder or file holds.
