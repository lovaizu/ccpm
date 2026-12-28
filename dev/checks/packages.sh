#!/bin/sh
set -e
cd "$(dirname "$0")"

for package in */package.json; do
  bun install --cwd "$(dirname "$package")" --frozen-lockfile "$@"
done
run_the_install_script_of_claude_code_that_bun_skips() {
  node claude-code/node_modules/@anthropic-ai/claude-code/install.cjs
}
run_the_install_script_of_claude_code_that_bun_skips
