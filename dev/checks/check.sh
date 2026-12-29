#!/bin/sh
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh

if ! command -v ast-grep >/dev/null 2>&1; then
  echo "check.sh: can't check for comments in code, as ast-grep is missing. Fix: run" \
    "\`sh setup.sh\`, then \`mise exec lefthook -- lefthook run pre-push --force\`" >&2
  exit 1
fi

refuse_ast_grep_ignore() {
  found=$(git grep -n --untracked 'ast-grep-[i]gnore' -- '*.py' '*.ts' '*.tsx' '*.mts' '*.cts' \
    '*.js' '*.mjs' '*.cjs' '*.css' '*.sh' '*/bin/overnight') || [ $? -eq 1 ]
  [ -n "$found" ] || return 0
  printf '%s\n' "$found" >&2
  echo "check.sh: each line above can hide a comment from ast-grep. Fix: remove the comment" \
    "that holds the word" >&2
  return 1
}
refuse_ast_grep_ignore

ast-grep test -c dev/checks/ast-grep/sgconfig.yml --skip-snapshot-tests
ast-grep scan -c dev/checks/ast-grep/sgconfig.yml --no-ignore hidden --globs '!.git/**'

python=dev/checks/python/pyproject.toml
held design ruff check --config "$python" .
ruff format --config "$python" --check .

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

held design vulture --config "$python"

if command -v complexipy >/dev/null 2>&1; then
  printf '%s\n' "$own_python" \
    | held design xargs complexipy --config "$python" --failed --plain \
      --cache-dir "$scratch/complexipy"
else
  echo "check.sh: how deep each function nests goes unchecked, as complexipy isn't installed. It"\
    "comes with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

held design pyrefly check -c "$python" --search-path dev/checks/scripts \
  --search-path plugins/rn/domain/scripts dev/checks/scripts/*.py

for plugin in plugins/*/; do
  plugin=$(basename "$plugin")
  code=$(git ls-files "plugins/$plugin/*.py" "dev/$plugin/tests/*.py")
  [ -n "$code" ] || continue
  tests="dev/$plugin/tests"
  import_paths=""
  [ ! -f "$tests/conftest.py" ] || import_paths=$(python3 -c '
import sys
before = list(sys.path)
sys.path.insert(0, sys.argv[1])
import conftest
print(" ".join("--search-path " + folder for folder in sys.path if folder not in before))
' "$tests")
  held design pyrefly check -c "$python" $import_paths $code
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

held design env OXLINT_TSGOLINT_PATH="$tools/tsgolint" \
  "$tools/oxlint" -c "$typescript/oxlint.config.ts" --ignore-pattern 'plugins/*/dist/**' \
  --ignore-pattern 'plugins/*/packages/**' --ignore-pattern dev/spot/file-routes.d.ts \
  --deny-warnings .
"$tools/oxfmt" -c "$typescript/.oxfmtrc.json" --check '**/*.{ts,tsx,js,mjs}' '!plugins/*/dist/**' \
  '!plugins/*/packages/**' '!dev/spot/file-routes.d.ts'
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
