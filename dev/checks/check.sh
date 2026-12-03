#!/bin/sh
# The checks CI runs on every push, and the pre-push hook before it, run from the top of the
# repository with the tools of python/pyproject.toml's dev group, each with its settings in the
# folder of dev/checks/ named for its kind: the checks' own code, the best practices, the figures,
# and the manifests.
set -e
# Each check of how the code is laid out reports what it's for around its findings.
. dev/checks/scripts/findings.sh
# What the checks write for themselves, such as complexipy's cache and coverage's data.
scratch="$(mktemp -d)"
trap 'rm -r "$scratch"' EXIT
# A shell stopped by a signal, as when a person stops a push or a tool times it out, skips the trap
# on exit, so each signal removes the folder too, and then stops the shell by itself.
for stop in INT TERM HUP; do
  trap "rm -r \"\$scratch\"; trap - EXIT $stop; kill -s $stop \$\$" $stop
done

# The Python tools take their settings from pyproject.toml, by its path, as none of them finds it
# from the top of the repository.
python=dev/checks/python/pyproject.toml
held design ruff check --config "$python" .
ruff format --config "$python" --check .

# A link is the file it points to, so the list leaves links out.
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
held design vulture --config "$python"

# A function whose maintainer must hold more in mind at once than one reading gives, by how deep its
# branches and loops nest, does more than one thing.
# complexipy counts it as cognitive complexity, up to pyproject.toml's limit.
if command -v complexipy >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs complexipy --config "$python" --failed --plain \
      --cache-dir "$scratch/complexipy"
else
  echo "check.sh: how deep each function nests goes unchecked, as complexipy isn't installed. It"\
    "comes with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

# A type that doesn't fit across a call is a fault that no test may reach.
held design pyrefly check -c "$python" --search-path dev/checks/scripts \
  --search-path plugins/rn/domain/scripts dev/checks/scripts/*.py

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
  held design pyrefly check -c "$python" $paths $code
done

# The repository's TypeScript and JavaScript, in dev/, in plugins/, and in the checks' settings,
# by the tools of typescript/package.json, each with its settings in that folder. Without the tools
# the checks fail, as a skipped check would pass code that nobody checked.
typescript=dev/checks/typescript
tools=$typescript/node_modules/.bin
if ! command -v bun >/dev/null 2>&1 || [ ! -d "$tools" ]; then
  echo "check.sh: can't check the TypeScript, as bun or $tools is missing. Fix: install Bun," \
    "then run \`bun install --frozen-lockfile\` in $typescript" >&2
  exit 1
fi
# What a tool writes, which no check reads: the page as built, and the routes' types that the build
# generates. Oxlint and oxfmt take it here, as each reads a pattern of its settings only inside the
# settings' folder.
# Import cycles, a function more complex than one reading can follow, and, in spot's page, Solid 2's
# rules and each layer importing only from the layers below it, by oxlint.config.ts.
held design "$tools/oxlint" -c "$typescript/oxlint.config.ts" --ignore-pattern 'plugins/*/dist/**' \
  --ignore-pattern dev/spot/file-routes.d.ts --deny-warnings .
# The format of the TypeScript and JavaScript alone, by .oxfmtrc.json.
"$tools/oxfmt" -c "$typescript/.oxfmtrc.json" --check '**/*.{ts,tsx,js,mjs}' '!plugins/*/dist/**' \
  '!dev/spot/file-routes.d.ts'
# The types of the code that runs on Bun and of the page, by the projects that tsconfig.json names.
# The mod's types come from Claude Code, whose check of the plugins' manifests below checks them.
bun check -b -p "$typescript"
# Code that nothing uses, by knip.ts, in the workspaces of package.json and in Mermaid's check, and
# code copied between any two files, by .jscpd.json.
held design "$tools/knip" -D "$typescript" --no-progress
held design "$tools/jscpd" -c "$typescript/.jscpd.json" --silent

# Each of rn's best practices holds to its schema, as every role reads it by that form.
python3 dev/checks/scripts/practices.py plugins/rn/domain/best-practices/*/best-practice.json

# Every figure carries the one style of dev/images/figures.css and sets no font or color of its own,
# so the figures look alike and one place changes a look, as .claude/rules/figures.md says.
python3 dev/checks/scripts/figures.py check

# Claude Code installs only a plugin's folder, so each plugin works from its own, and uses another
# plugin one way only, by its dependencies, as the plugin guide says of a plugin's folder.
python3 dev/checks/scripts/standalone.py check

# A Mermaid diagram GitHub can't parse shows as an error in its place, unseen until someone opens
# the page, so Mermaid's own parser parses each.
sh dev/checks/mermaid/mermaid.sh

# Each plugin's unit tests run on each push, as pytest finds them where pyproject.toml points it. A
# behavior that no test checks can break unseen, so the tests run every line and branch of what
# pyproject.toml has coverage count. The tests run once, on
# each core, as pyproject.toml has coverage start itself in each worker.
# pytest takes the top of the repository as its root, where testpaths lie.
COVERAGE_FILE="$scratch/.coverage" coverage run --rcfile="$python" -m pytest -c "$python" \
  --rootdir . -q -n auto -p no:cacheprovider
COVERAGE_FILE="$scratch/.coverage" coverage combine --rcfile="$python" -q
COVERAGE_FILE="$scratch/.coverage" held tests coverage report --rcfile="$python"

# spot's unit tests run on each push too, by dev/spot/package.json's test script, and run every line
# and branch of spot's code, as dev/spot/tests/README.md says.
SPOT_COVERAGE="$scratch/spot" bun run --cwd dev/spot --silent test
held tests bun dev/spot/tests/coverage/report.ts "$scratch/spot"

# spot's E2E test plays each of its cases, the golden path of spot's README and a question with no
# file open, once on each push, on spot's real server and page in Chromium, and its report, which
# counts each run's records, decides whether they held, as dev/spot/tests/e2e/README.md says. The report runs whether or not Playwright passed, so that it
# says which Then failed and where its record shows it.
SPOT_E2E_RECORDS="$scratch/e2e" dev/spot/node_modules/.bin/playwright test \
  -c dev/spot/tests/e2e || :
bun dev/spot/tests/e2e/report.ts "$scratch/e2e"

# Each plugin's manifest, and the types of each mod, by the declarations of the Claude Code that
# checks them.
if ! command -v claude >/dev/null 2>&1; then
  echo "check.sh: can't check the manifests and the mods' types, as claude is missing. Fix: run" \
    "\`bun install --frozen-lockfile\` and" \
    "\`node node_modules/@anthropic-ai/claude-code/install.cjs\` in dev/checks/claude-code, then" \
    "put dev/checks/claude-code/node_modules/.bin on the PATH" >&2
  exit 1
fi
for manifest in plugins/*/.claude-plugin/plugin.json; do
  claude plugin validate "${manifest%/.claude-plugin/plugin.json}" --strict
done
claude plugin validate . --strict
