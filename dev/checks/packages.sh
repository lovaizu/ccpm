#!/bin/sh
# Installs the packages of the checks from their locks, for setup.sh, the hook before each push, and
# CI alike, so that a folder that joins the checks reaches all three. Arguments go to `bun install`.
set -e
cd "$(dirname "$0")"

for package in */package.json; do
  bun install --cwd "$(dirname "$package")" --frozen-lockfile "$@"
done
# bun runs no package's install script, and Claude Code's own puts its binary in place.
node claude-code/node_modules/@anthropic-ai/claude-code/install.cjs
