#!/bin/sh
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh

if ! command -v ast-grep >/dev/null 2>&1; then
  echo "check.sh: can't check for comments in code, as ast-grep is missing. Fix: run" \
    "\`sh setup.sh\`, then \`mise exec lefthook -- lefthook run pre-push --force\`" >&2
  exit 1
fi

refuse_the_word_that_hides_a_comment_from_every_rule() {
  found=$(git grep -n --untracked 'ast-grep-[i]gnore' -- '*.py' '*.ts' '*.tsx' '*.mts' '*.cts' \
    '*.js' '*.mjs' '*.cjs' '*.css' '*.sh' '*/bin/overnight') || [ $? -eq 1 ]
  [ -n "$found" ] || return 0
  printf '%s\n' "$found" >&2
  echo "check.sh: each line above can hide a comment from ast-grep. Fix: remove the comment" \
    "that holds the word" >&2
  return 1
}
refuse_the_word_that_hides_a_comment_from_every_rule

ast-grep test -c dev/checks/ast-grep/sgconfig.yml --skip-snapshot-tests
ast-grep scan -c dev/checks/ast-grep/sgconfig.yml --no-ignore hidden --globs '!.git/**'

python_settings_by_path_as_no_tool_finds_them_from_here=dev/checks/python/pyproject.toml
python=$python_settings_by_path_as_no_tool_finds_them_from_here
held design ruff check --config "$python" .
ruff format --config "$python" --check .

list_python_files_without_links_to_them() {
  git ls-files '*.py' | while read -r file; do
    [ -L "$file" ] || echo "$file"
  done
}
own_python=$(list_python_files_without_links_to_them)

refuse_copied_code_and_import_cycles_across_all_files_at_once() {
  printf '%s\n' "$own_python" \
    | held design xargs pylint --disable=all --enable=duplicate-code,cyclic-import --score=no
}
if command -v pylint >/dev/null 2>&1; then
  refuse_copied_code_and_import_cycles_across_all_files_at_once
else
  echo "check.sh: copied code and import cycles go unchecked, as pylint isn't installed. It comes"\
    "with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

refuse_unused_code_that_a_maintainer_would_still_read_and_keep() {
  held design vulture --config "$python"
}
refuse_unused_code_that_a_maintainer_would_still_read_and_keep

refuse_functions_nested_too_deep_to_grasp_in_one_reading() {
  printf '%s\n' "$own_python" \
    | held design xargs complexipy --config "$python" --failed --plain \
      --cache-dir "$scratch/complexipy"
}
if command -v complexipy >/dev/null 2>&1; then
  refuse_functions_nested_too_deep_to_grasp_in_one_reading
else
  echo "check.sh: how deep each function nests goes unchecked, as complexipy isn't installed. It"\
    "comes with pyproject.toml's test-quality group, on Python 3.11 or later"
fi

refuse_types_that_misfit_a_call_that_no_test_may_reach() {
  held design pyrefly check -c "$python" "$@"
}
refuse_types_that_misfit_a_call_that_no_test_may_reach --search-path dev/checks/scripts \
  --search-path plugins/rn/domain/scripts dev/checks/scripts/*.py

for plugin in plugins/*/; do
  plugin=$(basename "$plugin")
  code=$(git ls-files "plugins/$plugin/*.py" "dev/$plugin/tests/*.py")
  [ -n "$code" ] || continue
  tests="dev/$plugin/tests"
  import_paths_as_the_tests_have_them=""
  [ ! -f "$tests/conftest.py" ] || import_paths_as_the_tests_have_them=$(python3 -c '
import sys
before = list(sys.path)
sys.path.insert(0, sys.argv[1])
import conftest
print(" ".join("--search-path " + folder for folder in sys.path if folder not in before))
' "$tests")
  refuse_types_that_misfit_a_call_that_no_test_may_reach $import_paths_as_the_tests_have_them $code
done

typescript=dev/checks/typescript
tools=$typescript/node_modules/.bin
require_each_tool_as_an_older_install_lacks_the_newer_ones() {
  for tool in "$@"; do
    if ! command -v bun >/dev/null 2>&1 || [ ! -x "$tools/$tool" ]; then
      echo "check.sh: can't check the TypeScript, as bun or $tools/$tool is missing. Fix: install" \
        "Bun, then run \`bun install --frozen-lockfile\` in $typescript" >&2
      exit 1
    fi
  done
}
require_each_tool_as_an_older_install_lacks_the_newer_ones oxlint tsgolint oxfmt knip jscpd

lint_leaving_out_built_files_here_as_settings_reach_only_their_folder() {
  tsgolint_as_oxlint_looks_only_where_it_runs="$tools/tsgolint"
  held design env OXLINT_TSGOLINT_PATH="$tsgolint_as_oxlint_looks_only_where_it_runs" \
    "$tools/oxlint" -c "$typescript/oxlint.config.ts" --ignore-pattern 'plugins/*/dist/**' \
    --ignore-pattern 'plugins/*/packages/**' --ignore-pattern dev/spot/file-routes.d.ts \
    --deny-warnings .
}
lint_leaving_out_built_files_here_as_settings_reach_only_their_folder
"$tools/oxfmt" -c "$typescript/.oxfmtrc.json" --check '**/*.{ts,tsx,js,mjs}' '!plugins/*/dist/**' \
  '!plugins/*/packages/**' '!dev/spot/file-routes.d.ts'
bun check -b -p "$typescript"
held design "$tools/knip" -D "$typescript" --no-progress
held design "$tools/jscpd" -c "$typescript/.jscpd.json" --silent

refuse_a_best_practice_in_a_form_that_the_roles_cant_read() {
  python3 dev/checks/scripts/practices.py plugins/rn/domain/best-practices/*/best-practice.json
}
refuse_a_best_practice_in_a_form_that_the_roles_cant_read

refuse_a_figure_that_strays_from_the_one_style() {
  python3 dev/checks/scripts/figures.py check
}
refuse_a_figure_that_strays_from_the_one_style

refuse_a_plugin_that_cant_work_from_its_own_folder_alone() {
  python3 dev/checks/scripts/standalone.py check
}
refuse_a_plugin_that_cant_work_from_its_own_folder_alone

refuse_a_diagram_that_github_would_show_as_an_error() {
  sh dev/checks/mermaid/mermaid.sh
}
refuse_a_diagram_that_github_would_show_as_an_error

if ! command -v claude >/dev/null 2>&1; then
  echo "check.sh: can't check the manifests and the mods' types, as claude is missing. Fix: run" \
    "\`bun install --frozen-lockfile\` and" \
    "\`node node_modules/@anthropic-ai/claude-code/install.cjs\` in dev/checks/claude-code, then" \
    "put dev/checks/claude-code/node_modules/.bin on the PATH" >&2
  exit 1
fi
refuse_a_manifest_that_would_fail_every_users_install() {
  for manifest in plugins/*/.claude-plugin/plugin.json; do
    claude plugin validate "${manifest%/.claude-plugin/plugin.json}" --strict
  done
  claude plugin validate . --strict
}
refuse_a_manifest_that_would_fail_every_users_install
