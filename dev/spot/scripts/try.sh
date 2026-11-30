#!/bin/sh
# How a developer tries spot while it's developed, in one command in the sandbox: Claude Code
# started on this worktree in a new session, with spot loaded from plugins/spot.
#
# Run it in the sandbox, from the top of the worktree, with no argument:
#
#   dev/spot/scripts/try.sh
set -e

usage="Usage, in the sandbox from the top of the worktree: dev/spot/scripts/try.sh"
if [ "$#" -ne 0 ]; then
  echo "try.sh: give no argument, as try.sh only starts Claude Code with spot loaded." \
    "$usage" >&2
  exit 2
fi
# Claude Code loads spot from plugins/spot of the folder it starts in.
if [ ! -f plugins/spot/.claude-plugin/plugin.json ]; then
  echo "try.sh: $(pwd) holds no plugins/spot/.claude-plugin/plugin.json, as it isn't the top of" \
    "the worktree. $usage" >&2
  exit 2
fi

exec claude --plugin-dir plugins/spot
