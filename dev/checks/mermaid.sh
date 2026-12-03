#!/bin/sh
# Every Mermaid diagram of the repository parsed as GitHub parses it, run from the top of the
# repository by dev/checks/check.sh. dev/checks/mermaid.mjs says how. The parser comes with
# dev/checks/bun.lock. Without the parser the check fails, because a skipped check would pass a
# diagram that nobody parsed.
here=$(dirname "$0")
if ! command -v node >/dev/null 2>&1 || [ ! -d "$here/node_modules/mermaid" ]; then
  echo "mermaid.sh: can't parse the Mermaid diagrams, as node or $here/node_modules is missing." \
    "Fix: install Node.js and Bun, then run \`bun install --frozen-lockfile\` in $here" >&2
  exit 1
fi
exec node "$here/mermaid.mjs"
