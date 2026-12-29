#!/bin/sh
set -e
cd "$(dirname "$0")"

for package in */package.json; do
  bun install --cwd "$(dirname "$package")" --frozen-lockfile "$@"
done
node claude-code/node_modules/@anthropic-ai/claude-code/install.cjs
