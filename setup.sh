#!/bin/sh
# What a worktree of ccpm takes for every check and test to run. Each step leaves what's already
# there, so that running it again in a ready worktree costs little.
set -eu
unset CDPATH
cd "$(dirname "$0")"

fail() {
  echo "setup.sh: $1 failed, for the reason above. Fix: $2, then run setup.sh again." >&2
  exit 1
}

# The PATH of the shell that ran this script, before the script adds to it.
shell_path=$PATH
mise=$(command -v mise || echo "$HOME/.local/bin/mise")
if [ ! -x "$mise" ]; then
  hint="check that curl is installed and reaches https://mise.run and https://github.com"
  # Not piped into sh, which would hide a failed download.
  installer=$(curl -fsSL https://mise.run) || fail "downloading mise's installer" "$hint"
  # Without the installer's own advice, which the end of this script gives.
  printf '%s\n' "$installer" | MISE_INSTALL_PATH="$mise" MISE_INSTALL_HELP=0 sh \
    || fail "installing mise" "$hint"
fi
PATH=$(dirname "$mise"):$PATH
export PATH

# Without the user's own config, whose tools aren't the worktree's to install, and held to the
# lock, which a plain install rewrites.
MISE_IGNORED_CONFIG_PATHS="${XDG_CONFIG_HOME:-$HOME/.config}/mise" mise install --locked \
  || fail "installing the tools of .config/mise/" \
    "run what mise asks for above, or check that it reaches https://github.com"

mise exec lefthook -- lefthook install \
  || fail "turning on the git hooks" "check that this folder is a git checkout you can write to"

for tools in typescript claude-code mermaid; do
  mise exec bun -- bun install --cwd "dev/checks/$tools" --frozen-lockfile \
    || fail "installing the packages of dev/checks/$tools" \
      "check that bun reaches its registry and that bun.lock there matches package.json"
done

claude_code=dev/checks/claude-code/node_modules
# The package holds a placeholder until its install.cjs puts the real binary in.
if ! "$claude_code/.bin/claude" --version >/dev/null 2>&1; then
  mise exec node -- node "$claude_code/@anthropic-ai/claude-code/install.cjs" \
    || fail "installing Claude Code's binary" "remove $claude_code"
fi

# Inexact, so that a package someone added to the environment stays. The test-quality group needs
# Python 3.11, and its complexipy has no built package for 3.15 on arm64, so uv would build it,
# which takes a C and a Rust toolchain.
mise exec uv -- uv sync --locked --inexact --python '>=3.11,<3.15' --project dev/checks/python \
  --group test-quality \
  || fail "installing the Python packages of dev/checks/python" \
    "check that uv reaches its index and that uv.lock there matches pyproject.toml"

playwright() {
  mise exec node -- dev/spot/node_modules/.bin/playwright "$@"
}

# Playwright runs apt whether or not anything is missing, which takes sudo and time. Its dry run
# takes neither, but counts a package that apt would only upgrade as missing too.
lacks_system_libraries() {
  [ "$(uname -s)" = Linux ] || return 1
  report=$(playwright install-deps --dry-run chromium 2>&1) && return 1
  packages=$(printf '%s\n' "$report" | sed -n 's/^  \([a-z0-9][a-z0-9.+-]*\)$/\1/p')
  [ -n "$packages" ] || return 0
  # shellcheck disable=SC2016,SC2086 # dpkg-query's own format, and one argument for each package
  states=$(dpkg-query -W -f='${db:Status-Status}\n' $packages 2>/dev/null) || return 0
  printf '%s\n' "$states" | grep -qvx installed
}

# The E2E tests run headless, for which Chromium's headless shell is enough.
set -- install --only-shell chromium
if lacks_system_libraries; then
  set -- install --with-deps --only-shell chromium
fi
playwright "$@" \
  || fail "installing Chromium for spot's E2E tests" \
    "check that you may use sudo, that apt reaches its sources, and that Playwright's download\
 hosts are reachable"

# An activated shell, which sets MISE_SHELL, takes up at its next prompt the tools that this run
# installed.
shell_finds_tools() (
  [ -z "${MISE_SHELL:-}" ] || return 0
  PATH=$shell_path
  for tool in mise lefthook uv node bun; do
    command -v "$tool" >/dev/null || return 1
  done
)

echo "setup.sh: this worktree is ready for every check and test."
if ! shell_finds_tools; then
  shims=${MISE_SHIMS_DIR:-${MISE_DATA_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/mise}/shims}
  case "${SHELL:-}" in
    */zsh) settings='~/.zshrc' line="eval \"\$($mise activate zsh)\"" ;;
    */bash) settings='~/.bashrc' line="eval \"\$($mise activate bash)\"" ;;
    # Shims find the tools in any shell, with no activation of its own.
    *)
      settings="your shell's settings"
      line="export PATH=\"$shims:$(dirname "$mise"):\$PATH\""
      ;;
  esac
  echo "setup.sh: your shell doesn't find mise or its tools yet. Add this line to $settings," \
    "then open a new shell:"
  echo "  $line"
fi
