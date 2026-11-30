#!/bin/sh
# How a developer tries spot while it's developed, in one command on the host: the sandbox's port
# 7531, where spot's page listens by default, published to the host's loopback, and Claude Code
# started in the sandbox on this worktree, its last conversation continued, with spot loaded from
# plugins/spot.
#
# Run it on the host, from the top of the worktree, with the sandbox's name as `sbx ls` lists it:
#
#   dev/spot/scripts/try.sh <sandbox-name>
#
# The script is sh, as the host may lack Bun.
set -e

usage="Usage, on the host from the top of the worktree: dev/spot/scripts/try.sh <sandbox-name>"
if [ "$#" -ne 1 ] || [ -z "$1" ]; then
  echo "try.sh: give the sandbox's name alone, as \`sbx ls\` lists it. $usage" >&2
  exit 2
fi
sandbox=$1
# sbx mounts the worktree in the sandbox at the same path, so Claude Code starts in this folder
# there and loads spot from its plugins/spot.
if [ ! -f plugins/spot/.claude-plugin/plugin.json ]; then
  echo "try.sh: $(pwd) holds no plugins/spot/.claude-plugin/plugin.json, as it isn't the top of" \
    "the worktree. $usage" >&2
  exit 2
fi

# Also the default of Port in plugins/spot/.claude-plugin/plugin.json.
port=7531
# sbx refuses a sandbox it doesn't know with a message naming it. The list is taken apart from
# grep, as set -e stops the script at that refusal here and wouldn't inside a pipe.
published=$(sbx port ls "$sandbox" --format json)
# The JSON lists each published port with its sandbox_port as a number. The host may lack jq, so
# grep finds the field. A port published a second time would fail, so it's published only once.
if ! printf '%s\n' "$published" |
  grep -Eq "\"sandbox_port\"[[:space:]]*:[[:space:]]*$port([^0-9]|\$)"; then
  # With no host address, sbx binds the host's loopback alone, so only this machine reaches the page.
  sbx port publish "$sandbox" "$port:$port"
fi

# A command that sbx exec runs directly starts no shell, so a login shell sets up the PATH that the
# sandbox's tools need, such as the ones Git's hooks run on a push.
exec sbx exec -it -w "$(pwd)" "$sandbox" \
  bash -lc 'exec claude --continue --plugin-dir plugins/spot'
