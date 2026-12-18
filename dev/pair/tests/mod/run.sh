#!/bin/sh
# `claude plugin test` runs the cases under the mod's own folder, and loads no module through a link
# out of it, so it runs a copy of pairbell with these cases laid where their imports reach pairbell
# as they do in the repository. The claude of dev/checks/claude-code is the one that the checks run.
set -e
. dev/checks/scripts/scratch.sh
mod="$scratch/mod"
mkdir -p "$mod/.claude-plugin" "$mod/hooks" "$mod/plugins/pair" "$mod/dev/pair/tests"
cp -R plugins/pair/hooks plugins/pair/packages plugins/pair/types "$mod/plugins/pair/"
cp -R dev/pair/tests/mod "$mod/dev/pair/tests/"
sed 's|"./register.ts"|"../plugins/pair/hooks/register.ts"|' plugins/pair/hooks/hooks.json >"$mod/hooks/hooks.json"
sed 's|"./types/|"./plugins/pair/types/|' plugins/pair/.claude-plugin/plugin.json >"$mod/.claude-plugin/plugin.json"
PATH="$PWD/dev/checks/claude-code/node_modules/.bin:$PATH" claude plugin test "$mod"
