#!/bin/sh
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh

pyproject=dev/checks/python/pyproject.toml
held design ruff check --config "$pyproject" .
ruff format --config "$pyproject" --check .

python3 dev/checks/comments plugins/rn plugins/dog plugins/overnight \
  dev/rn dev/dog dev/overnight dev/checks setup.sh

own_python=$(git ls-files '*.py' | while read -r file; do
  [ -L "$file" ] || echo "$file"
done)

if command -v pylint >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs pylint --disable=all --enable=duplicate-code,cyclic-import --score=no
else
  echo "check.sh: copied code and import cycles go unchecked, as pylint isn't installed. It comes"\
    "with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

held design vulture --config "$pyproject"

if command -v complexipy >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs complexipy --config "$pyproject" --failed --plain \
      --cache-dir "$scratch/complexipy"
else
  echo "check.sh: how deep each function nests goes unchecked, as complexipy isn't installed. It"\
    "comes with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

held design pyrefly check -c "$pyproject" --search-path dev/checks/scripts \
  --search-path dev/checks/comments --search-path plugins/rn/domain/scripts \
  dev/checks/scripts/*.py dev/checks/comments/*.py

for plugin in plugins/*/; do
  plugin=$(basename "$plugin")
  code=$(git ls-files "plugins/$plugin/*.py" "dev/$plugin/tests/*.py")
  [ -n "$code" ] || continue
  tests="dev/$plugin/tests"
  search_paths=""
  [ ! -f "$tests/conftest.py" ] || search_paths=$(python3 -c '
import sys
before = list(sys.path)
sys.path.insert(0, sys.argv[1])
import conftest
print(" ".join("--search-path " + folder for folder in sys.path if folder not in before))
' "$tests")
  held design pyrefly check -c "$pyproject" $search_paths $code
done

typescript=dev/checks/typescript
tools=$typescript/node_modules/.bin
for tool in oxlint tsgolint oxfmt knip jscpd; do
  if ! command -v bun >/dev/null 2>&1 || [ ! -x "$tools/$tool" ]; then
    echo "check.sh: can't check the TypeScript, as bun or $tools/$tool is missing. Fix: install" \
      "Bun, then run \`bun install --frozen-lockfile\` in $typescript" >&2
    exit 1
  fi
done
built_page='plugins/*/dist/**'
built_packages='plugins/*/packages/**'
generated_route_types=dev/spot/file-routes.d.ts
held design env OXLINT_TSGOLINT_PATH="$tools/tsgolint" "$tools/oxlint" \
  -c "$typescript/oxlint.config.ts" --ignore-pattern "$built_page" \
  --ignore-pattern "$built_packages" --ignore-pattern "$generated_route_types" \
  --deny-warnings .
"$tools/oxfmt" -c "$typescript/.oxfmtrc.json" --check '**/*.{ts,tsx,js,mjs}' "!$built_page" \
  "!$built_packages" "!$generated_route_types"
bun check -b -p "$typescript"
held design "$tools/knip" -D "$typescript" --no-progress
held design "$tools/jscpd" -c "$typescript/.jscpd.json" --silent

python3 dev/checks/scripts/practices.py plugins/rn/domain/best-practices/*/best-practice.json

python3 dev/checks/scripts/figures.py check

python3 dev/checks/scripts/standalone.py check

sh dev/checks/mermaid/mermaid.sh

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
