#!/bin/sh
# The checks CI runs on every push, and the pre-push hook before it, run from the top of the
# repository with the tools of pyproject.toml's dev group: the checks' own code, the best
# practices, the figures, and the manifests.
set -e
# Each check of how the code is laid out reports what it's for around its findings.
. dev/scripts/findings.sh
# What the checks write for themselves, such as complexipy's cache and coverage's data.
scratch="$(mktemp -d)"
trap 'rm -r "$scratch"' EXIT
# A shell stopped by a signal, as when a person stops a push or a tool times it out, skips the trap
# on exit, so each signal removes the folder too, and then stops the shell by itself.
for stop in INT TERM HUP; do
  trap "rm -r \"\$scratch\"; trap - EXIT $stop; kill -s $stop \$\$" $stop
done

held design ruff check .
ruff format --check .

# The repository's own Python, which the checks below read whole. A link is the file it points to,
# so the list leaves it out.
own_python=$(git ls-files '*.py' | while read -r file; do
  [ -L "$file" ] || echo "$file"
done)

# A fix to code copied between files lands in one and leaves the other wrong, so the repository
# keeps code more than one file needs once, as Code kept once of
# .claude/rules/plugin-development.md says. Two modules that import each other can't change or be tested apart, so each architecture's
# Test strategy checks for import cycles too. The check reads every file at once, as a copy or a
# cycle can lie in any two.
if command -v pylint >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs pylint --disable=all --enable=duplicate-code,cyclic-import --score=no
else
  echo "check.sh: copied code and import cycles go unchecked, as pylint isn't installed. It comes"\
    "with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

# Code that nothing uses still asks its maintainer to read it and keep it in line with the rest, so
# the repository keeps none. vulture names each name that no file reads, by pyproject.toml.
held design vulture

# A function whose maintainer must hold more in mind at once than one reading gives, by how deep its
# branches and loops nest, does more than one thing.
# complexipy counts it as cognitive complexity, up to pyproject.toml's limit.
if command -v complexipy >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs complexipy --failed --plain --cache-dir "$scratch/complexipy"
else
  echo "check.sh: how deep each function nests goes unchecked, as complexipy isn't installed. It"\
    "comes with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

# The checks' own Python, and each plugin's code with its tests, as a type that doesn't fit across a
# call is a fault no test may reach.
held design pyrefly check --search-path dev/scripts --search-path plugins/rn/domain/scripts dev/scripts/*.py

for plugin in plugins/*/; do
  plugin=$(basename "$plugin")
  code=$(git ls-files "plugins/$plugin/*.py" "dev/$plugin/tests/*.py")
  [ -n "$code" ] || continue
  # The type checker finds the plugin's code where its tests find it: on the import path that the
  # tests' conftest.py sets, and in the tests' folder, where their helpers lie.
  tests="dev/$plugin/tests"
  paths=""
  [ ! -f "$tests/conftest.py" ] || paths=$(python3 -c '
import sys
before = list(sys.path)
sys.path.insert(0, sys.argv[1])
import conftest
print(" ".join("--search-path " + folder for folder in sys.path if folder not in before))
' "$tests")
  held design pyrefly check $paths $code
done

# spot's TypeScript, the page's in dev/spot and the plugin's in plugins/spot, by the tools of
# dev/spot/package.json, with the settings that dev/spot holds. Without the tools the checks fail,
# as a skipped check would pass code that nobody checked.
tools=dev/spot/node_modules/.bin
spot="dev/spot/src dev/spot/vite.config.ts dev/spot/oxlint.config.ts dev/spot/knip.ts
  plugins/spot/hooks plugins/spot/server plugins/spot/scripts"
if ! command -v bun >/dev/null 2>&1 || [ ! -d "$tools" ]; then
  echo "check.sh: can't check spot's TypeScript, as bun or $tools is missing. Fix: install Bun," \
    "then run \`bun install --frozen-lockfile\` in dev/spot" >&2
  exit 1
fi
# Solid 2's rules, import cycles, a function more complex than one reading can follow, and each
# layer of the page importing only from the layers below it, by dev/spot/oxlint.config.ts.
held design "$tools/oxlint" -c dev/spot/oxlint.config.ts --deny-warnings $spot
"$tools/oxfmt" -c dev/spot/.oxfmtrc.json --check $spot
# The types of the page, and of the server and the scripts, which run on Bun. The mod's types come
# from Claude Code, which lays them in the plugin's folder as it loads the plugin from there, as
# `claude --plugin-dir plugins/spot` does.
(cd dev/spot && bun check && bun check -p tsconfig.server.json)
if [ -d plugins/spot/.claude-plugin/types/claude-code ]; then
  (cd dev/spot && bun check -p tsconfig.mod.json)
else
  echo "check.sh: the mod's types go unchecked, as Claude Code hasn't laid its declarations in"\
    "plugins/spot/.claude-plugin/types. Run \`claude --plugin-dir plugins/spot\` once to lay them"
fi
# The page's code that nothing uses, by dev/spot/knip.ts, and code copied between any two files.
(cd dev/spot && held design node_modules/.bin/knip --no-progress)
held design "$tools/jscpd" --exit-code 1 --silent $spot

# Each of rn's best practices holds to its schema, as every role reads it by that form.
python3 dev/scripts/practices.py plugins/rn/domain/best-practices/*/best-practice.json

# Every figure carries the one style of dev/images/figures.css and sets no font or color of its own,
# so the figures look alike and one place changes a look, as .claude/rules/figures.md says.
python3 dev/scripts/figures.py check

# Claude Code installs only a plugin's folder, so each plugin works from its own, and uses another
# plugin one way only, by its dependencies, as the plugin guide says of a plugin's folder.
python3 dev/scripts/standalone.py check

# A Mermaid diagram GitHub can't parse shows as an error in its place, unseen until someone opens
# the page, so Mermaid's own parser parses each.
sh dev/scripts/mermaid.sh

# Each plugin's unit tests run on each push, as pytest finds them where pyproject.toml points it. A
# behavior that no test checks can break unseen, so the tests run every line and branch of what
# pyproject.toml has coverage count. The tests run once, on
# each core, as pyproject.toml has coverage start itself in each worker.
COVERAGE_FILE="$scratch/.coverage" coverage run --rcfile=pyproject.toml -m pytest -q -n auto \
  -p no:cacheprovider
COVERAGE_FILE="$scratch/.coverage" coverage combine -q
COVERAGE_FILE="$scratch/.coverage" held tests coverage report

for manifest in plugins/*/.claude-plugin/plugin.json; do
  claude plugin validate "${manifest%/.claude-plugin/plugin.json}" --strict
done
claude plugin validate . --strict
