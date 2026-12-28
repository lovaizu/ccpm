#!/bin/sh
set -eu
unset CDPATH
cd "$(dirname "$0")"

fail() {
  echo "setup.sh: $1 failed, for the reason above. Fix: $2, then run setup.sh again." >&2
  exit 1
}

path_before_setup=$PATH
mise=$(command -v mise || echo "$HOME/.local/bin/mise")
install_mise_once_its_installer_is_whole() {
  hint="check that curl is installed and reaches https://mise.run and https://github.com"
  whole_installer=$(curl -fsSL https://mise.run) || fail "downloading mise's installer" "$hint"
  printf '%s\n' "$whole_installer" | MISE_INSTALL_PATH="$mise" MISE_INSTALL_HELP=0 sh \
    || fail "installing mise" "$hint"
}
[ -x "$mise" ] || install_mise_once_its_installer_is_whole
PATH=$(dirname "$mise"):$PATH
export PATH

leave_out_the_users_own_tools() {
  export MISE_IGNORED_CONFIG_PATHS="${XDG_CONFIG_HOME:-$HOME/.config}/mise"
  MISE_CEILING_PATHS=$(dirname "$PWD")
  export MISE_CEILING_PATHS
}
leave_out_the_users_own_tools

mise install --locked \
  || fail "installing the tools of .config/mise/" \
    "run what mise asks for above, or check that it reaches https://github.com"

mise exec lefthook -- lefthook install \
  || fail "turning on the git hooks" "check that this folder is a git checkout you can write to"

mise exec node bun -- sh dev/checks/packages.sh \
  || fail "installing the packages of the checks" \
    "check that bun reaches its registry and that each bun.lock in dev/checks matches the\
 package.json beside it"

python_that_complexipy_is_built_for='>=3.11,<3.15'
mise exec uv -- uv sync --locked --inexact --python "$python_that_complexipy_is_built_for" \
  --project dev/checks/python --group test-quality \
  || fail "installing the Python packages of dev/checks/python" \
    "check that uv reaches its index and that uv.lock there matches pyproject.toml"

playwright() {
  mise exec node -- dev/spot/node_modules/.bin/playwright "$@"
}

any_not_installed() {
  # shellcheck disable=SC2016,SC2086 # dpkg-query's own format, and one argument for each package
  states=$(dpkg-query -W -f='${db:Status-Status}\n' $1 2>/dev/null) || return 0
  printf '%s\n' "$states" | grep -qvx installed
}

lacks_system_libraries_without_asking_apt() {
  [ "$(uname -s)" = Linux ] || return 1
  report=$(playwright install-deps --dry-run chromium 2>&1) && return 1
  missing_or_upgradable=$(printf '%s\n' "$report" \
    | sed -n 's/^  \([a-z0-9][a-z0-9.+-]*\)$/\1/p')
  [ -n "$missing_or_upgradable" ] || return 0
  any_not_installed "$missing_or_upgradable"
}

set -- install --only-shell chromium
if lacks_system_libraries_without_asking_apt; then
  set -- install --with-deps --only-shell chromium
fi
playwright "$@" \
  || fail "installing Chromium for spot's E2E tests" \
    "check that you may use sudo, that apt reaches its sources, and that Playwright's download\
 hosts are reachable"

mise_activated_the_shell() {
  [ -n "${MISE_SHELL:-}" ]
}

shell_finds_tools_at_its_next_prompt() (
  ! mise_activated_the_shell || return 0
  tools=$(mise ls --current --no-header | cut -d " " -f 1)
  PATH=$path_before_setup
  for tool in mise $tools; do
    command -v "$tool" >/dev/null || return 1
  done
)

echo "setup.sh: this worktree is ready for every check and test."
if ! shell_finds_tools_at_its_next_prompt; then
  shims=${MISE_SHIMS_DIR:-${MISE_DATA_DIR:-${XDG_DATA_HOME:-$HOME/.local/share}/mise}/shims}
  case "${SHELL:-}" in
    */zsh) settings='~/.zshrc' line="eval \"\$($mise activate zsh)\"" ;;
    */bash) settings='~/.bashrc' line="eval \"\$($mise activate bash)\"" ;;
    *)
      settings="your shell's settings"
      line="export PATH=\"$shims:$(dirname "$mise"):\$PATH\""
      ;;
  esac
  echo "setup.sh: your shell doesn't find mise or its tools yet. Add this line to $settings," \
    "then open a new shell:"
  echo "  $line"
fi
