#!/bin/sh
# How a developer tries spot while it's developed, in one command on the host: the sandbox's port
# 7531, where spot's page listens by default, published to the host's loopback, and Claude Code
# started in the sandbox on this worktree in a new session, with spot loaded from plugins/spot.
#
# Run it on the host, from the top of the worktree, with no argument:
#
#   dev/spot/scripts/try.sh
#
# The sandbox is the one whose workspace is this folder or the nearest folder above it, as `sbx ls`
# lists them. The script is sh, as the host may lack Bun.
set -e

usage="Usage, on the host from the top of the worktree: dev/spot/scripts/try.sh"
# A sandbox has no sbx, so where sbx isn't found, try.sh runs somewhere other than the host.
if ! command -v sbx >/dev/null 2>&1; then
  echo "try.sh: sbx isn't found here, as try.sh runs on the host, where sbx is, not in a" \
    "sandbox. $usage" >&2
  exit 2
fi
if [ "$#" -ne 0 ]; then
  echo "try.sh: give no argument, as try.sh finds the sandbox whose workspace holds this folder." \
    "$usage" >&2
  exit 2
fi
# sbx mounts the worktree in the sandbox at the same path, so Claude Code starts in this folder
# there and loads spot from its plugins/spot.
if [ ! -f plugins/spot/.claude-plugin/plugin.json ]; then
  echo "try.sh: $(pwd) holds no plugins/spot/.claude-plugin/plugin.json, as it isn't the top of" \
    "the worktree. $usage" >&2
  exit 2
fi

# sbx ls gives each sandbox as an object with its name and its workspaces, the first being the one
# it was created on and each other one an extra mount. Older sbx wraps the list in {"sandboxes":
# [...]}, which the same reading takes. The host may lack jq, so awk reads the JSON and gives each
# sandbox as its name and its first workspace, a tab apart. The list is taken apart from awk, as
# set -e stops the script at a failure of sbx here and wouldn't inside a pipe.
listed=$(sbx ls --format json)
sandboxes=$(printf '%s\n' "$listed" | awk '
  { json = json $0 "\n" }
  END {
    n = length(json)
    for (i = 1; i <= n; i++) {
      c = substr(json, i, 1)
      if (c == "{") { d++; kind[d] = "{"; want_key[d] = 1; name[d] = ""; ws[d] = ""; has[d] = 0 }
      else if (c == "[") { d++; kind[d] = "["; item[d] = 0 }
      else if (c == "}") { if (has[d]) print name[d] "\t" ws[d]; d-- }
      else if (c == "]") d--
      else if (c == ":") want_key[d] = 0
      else if (c == ",") { if (kind[d] == "{") want_key[d] = 1; else item[d]++ }
      else if (c == "\"") {
        s = ""
        for (i++; (c = substr(json, i, 1)) != "\""; i++) {
          if (c == "\\") {
            c = substr(json, ++i, 1)
            if (c == "n") c = "\n"
            else if (c == "t") c = "\t"
            else if (c == "u") { c = sprintf("%c", hex(substr(json, i + 1, 4))); i += 4 }
          }
          s = s c
        }
        if (kind[d] == "{" && want_key[d]) { key[d] = s; if (s == "workspaces") has[d] = 1 }
        else if (kind[d] == "{" && key[d] == "name") name[d] = s
        else if (kind[d] == "[" && kind[d - 1] == "{" && key[d - 1] == "workspaces" && item[d] == 0)
          ws[d - 1] = s
      }
    }
  }
  function hex(h,   v, k) {
    for (k = 1; k <= 4; k++) v = v * 16 + index("0123456789abcdef", tolower(substr(h, k, 1))) - 1
    return v
  }
')

# The workspace nearest to this folder is the longest one that holds it, by its path as the shell
# gives it or with its links resolved, as either may be the one sbx keeps.
here=$(pwd)
here_resolved=$(pwd -P)
tab=$(printf '\t')
seen=""
sandbox=""
nearest=-1
while IFS="$tab" read -r name workspace; do
  [ -n "$name" ] || continue
  seen="$seen${seen:+, }$name ($workspace)"
  root=${workspace%/}
  case $here/ in "$root"/*) ;; *) case $here_resolved/ in "$root"/*) ;; *) continue ;; esac ;; esac
  if [ "${#root}" -gt "$nearest" ]; then
    nearest=${#root}
    sandbox=$name
    fitting=$name
  elif [ "${#root}" -eq "$nearest" ]; then
    fitting="$fitting, $name"
  fi
done <<EOF
$sandboxes
EOF
if [ -z "$sandbox" ]; then
  echo "try.sh: no sandbox's workspace holds $here. The sandboxes that sbx ls lists:" \
    "${seen:-none}. Run try.sh from a worktree in a sandbox's workspace." >&2
  exit 2
fi
if [ "$fitting" != "$sandbox" ]; then
  echo "try.sh: the sandboxes $fitting share the workspace nearest to $here, so try.sh can't" \
    "tell which to use. The sandboxes that sbx ls lists: $seen." >&2
  exit 2
fi

# Also the default of Port in plugins/spot/.claude-plugin/plugin.json.
port=7531
# The list is taken apart from grep, as set -e stops the script at a failure of sbx here and
# wouldn't inside a pipe.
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
  bash -lc 'exec claude --plugin-dir plugins/spot'
