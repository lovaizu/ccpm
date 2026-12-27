from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import pytest
from checks_doubles import copy_from_repository, run, write_program

MISE = """#!/bin/sh
echo "mise $*" >> "$DOUBLES_RAN"
case "$*" in
  *"install-deps --dry-run"*) printf '%s\n' "$DRY_RUN_REPORT"; exit "$DRY_RUN_CODE" ;;
  "install --locked")
    echo "$MISE_IGNORED_CONFIG_PATHS" > "$DOUBLES_RAN.ignored"
    echo "$MISE_CEILING_PATHS" > "$DOUBLES_RAN.ceiling"
    ;;
  "ls --current --no-header") echo "$MISE_TOOL 1.0" ;;
esac
"""

CURL = """#!/bin/sh
echo "curl $*" >> "$DOUBLES_RAN"
[ -z "${CURL_FAILS:-}" ] || exit 22
cat <<'EOF'
echo "installer MISE_INSTALL_HELP=$MISE_INSTALL_HELP" >> "$DOUBLES_RAN"
mkdir -p "$(dirname "$MISE_INSTALL_PATH")"
cp "$MISE_DOUBLE" "$MISE_INSTALL_PATH"
EOF
"""

APT_WOULD_INSTALL = "The following packages will be installed:\n  libnss3\n  libgbm1"


class Worktree:
    def __init__(self, root: Path) -> None:
        self.root = root / "worktree"
        self.tools = root / "tools"
        self.home = root / "home"
        self.log = root / "ran"
        self.home.mkdir(parents=True)
        copy_from_repository(["setup.sh"], self.root)
        self.tools.mkdir()
        for name in ["sh", "dirname", "cat", "cp", "mkdir", "sed", "grep", "cut"]:
            (self.tools / name).symlink_to(shutil.which(name))
        write_program(self.tools / "mise", MISE)
        write_program(self.tools / "curl", CURL)
        write_program(self.tools / "uname", "#!/bin/sh\necho Linux\n")
        write_program(self.tools / "dpkg-query", '#!/bin/sh\nprintf "%s\\n" $DPKG_STATES\n')
        self.env = {
            "PATH": str(self.tools),
            "HOME": str(self.home),
            "DOUBLES_RAN": str(self.log),
            "MISE_DOUBLE": str(root / "mise-to-install"),
            "MISE_TOOL": "sh",
            "DRY_RUN_REPORT": APT_WOULD_INSTALL,
            "DRY_RUN_CODE": "1",
            "DPKG_STATES": "installed installed",
        }
        write_program(root / "mise-to-install", MISE)

    def set_up(self, **env: str) -> subprocess.CompletedProcess[str]:
        return run(["sh", "setup.sh"], self.root, {**self.env, **env})

    def calls(self) -> list[str]:
        return self.log.read_text().splitlines() if self.log.exists() else []

    def chromium_install(self) -> str:
        return next(line for line in self.calls() if "playwright install " in line).split(
            "playwright "
        )[1]

    def without_mise(self) -> None:
        (self.tools / "mise").unlink()


@pytest.fixture
def worktree(tmp_path: Path) -> Worktree:
    return Worktree(tmp_path.resolve())


def test_running_it_again_in_a_ready_worktree_downloads_no_installer_and_passes(
    worktree: Worktree,
) -> None:
    """Given mise installed and no system library missing
    When setup.sh runs
    Then it downloads nothing of its own and passes, so that a run in a ready worktree costs
    little."""
    result = worktree.set_up()
    assert result.returncode == 0
    assert not [line for line in worktree.calls() if line.startswith("curl ")]


def test_a_failed_download_of_mises_installer_stops_it(worktree: Worktree) -> None:
    """Given no mise, and a download of its installer that fails, which a pipe into sh would hide
    When setup.sh runs
    Then it exits nonzero, names the download, and installs nothing."""
    worktree.without_mise()
    result = worktree.set_up(CURL_FAILS="1")
    assert result.returncode == 1
    assert "downloading mise's installer failed" in result.stderr
    assert [line.split()[0] for line in worktree.calls()] == ["curl"]


def test_mises_installer_gives_no_advice_of_its_own(worktree: Worktree) -> None:
    """Given no mise, and setup.sh that ends with its own advice on the shell
    When setup.sh installs mise
    Then the installer is told to give none."""
    worktree.without_mise()
    result = worktree.set_up()
    assert result.returncode == 0
    assert "installer MISE_INSTALL_HELP=0" in worktree.calls()


def test_mise_reads_no_settings_of_the_users_own(worktree: Worktree) -> None:
    """Given the user's settings in mise's own folder or above the worktree, whose tools aren't
    the worktree's to install
    When setup.sh installs the tools
    Then mise is told to read neither."""
    worktree.set_up(XDG_CONFIG_HOME="/config")
    assert Path(f"{worktree.log}.ignored").read_text() == "/config/mise\n"
    assert Path(f"{worktree.log}.ceiling").read_text() == f"{worktree.root.parent}\n"


def test_the_tools_are_installed_as_the_lock_pins_them(worktree: Worktree) -> None:
    """Given a lock of the tools, which a plain install rewrites
    When setup.sh installs them
    Then the install is held to the lock."""
    worktree.set_up()
    assert "mise install --locked" in worktree.calls()


def test_the_python_packages_keep_what_was_added_and_need_no_build(worktree: Worktree) -> None:
    """Given a package that someone added to the environment, and complexipy, which has no built
    package for Python 3.15 on Linux on arm64, so that uv would build it with a C and a Rust
    toolchain
    When setup.sh installs the Python packages
    Then uv leaves the added package and takes a Python from 3.11 to below 3.15."""
    worktree.set_up()
    sync = next(line for line in worktree.calls() if "uv sync" in line)
    assert "--inexact" in sync
    assert "--python >=3.11,<3.15" in sync


@pytest.mark.parametrize(
    ("states", "expected"),
    [
        pytest.param(
            "installed installed",
            "install --only-shell chromium",
            id="apt would only upgrade each",
        ),
        pytest.param(
            "installed not-installed",
            "install --with-deps --only-shell chromium",
            id="one is missing",
        ),
    ],
)
def test_only_a_missing_library_brings_in_apt_and_sudo(
    worktree: Worktree, states: str, expected: str
) -> None:
    """Given Playwright's dry run, which takes no sudo, lists packages, those that apt would only
    upgrade among them
    When setup.sh installs Chromium, of which the headless E2E tests take the headless shell alone
    Then it has Playwright run apt only where a listed package isn't installed."""
    worktree.set_up(DPKG_STATES=states)
    assert worktree.chromium_install() == expected


def test_an_activated_shell_gets_no_advice(worktree: Worktree) -> None:
    """Given an activated shell, which sets MISE_SHELL and takes up new tools at its next prompt
    When setup.sh installs a tool that the shell doesn't find yet
    Then it gives no advice."""
    result = worktree.set_up(MISE_SHELL="bash", MISE_TOOL="a-tool-not-yet-found")
    assert "your shell doesn't find" not in result.stdout


@pytest.mark.parametrize(
    ("shell", "advice"),
    [
        pytest.param("/bin/zsh", 'activate zsh)"', id="zsh"),
        pytest.param("/bin/bash", 'activate bash)"', id="bash"),
        pytest.param(
            "/bin/fish", 'export PATH="/shims:', id="shims, which need no activation of any shell"
        ),
    ],
)
def test_a_shell_that_finds_no_tools_is_told_the_line_to_add(
    worktree: Worktree, shell: str, advice: str
) -> None:
    """Given a shell that isn't activated and doesn't find an installed tool
    When setup.sh ends
    Then it gives the line for that shell."""
    result = worktree.set_up(SHELL=shell, MISE_TOOL="a-tool-not-yet-found", MISE_SHIMS_DIR="/shims")
    assert advice in result.stdout
