#!/bin/sh
set -e

if [ ! -f plugins/spot/.claude-plugin/plugin.json ]; then
  echo "try.sh: $(pwd) holds no plugins/spot/.claude-plugin/plugin.json, as it isn't the top of" \
    "the worktree. Usage, in the sandbox from the top of the worktree: dev/spot/scripts/try.sh" >&2
  exit 2
fi

exec claude --plugin-dir plugins/spot
