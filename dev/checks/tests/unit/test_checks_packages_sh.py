from __future__ import annotations

import os
import subprocess
from pathlib import Path

from checks_doubles import copy_from_repository, write_program

INSTALL_SCRIPT = "claude-code/node_modules/@anthropic-ai/claude-code/install.cjs"


def test_each_folder_of_packages_is_installed_from_its_lock(tmp_path: Path) -> None:
    """Given folders of packages, a newly joined one among them, which setup.sh, the hook before
    each push, and CI all install by packages.sh, and bun, which runs no package's install script
    When packages.sh takes an argument
    Then bun installs each folder from its lock with that argument, and Claude Code's own install
    script, which puts its binary in place, runs after them."""
    copy_from_repository(["dev/checks/packages.sh"], tmp_path)
    for folder in ["claude-code", "newcomer"]:
        (tmp_path / "dev/checks" / folder).mkdir()
        (tmp_path / "dev/checks" / folder / "package.json").write_text("{}")
    for tool in ["bun", "node"]:
        write_program(tmp_path / "tools" / tool)
    env = dict(os.environ, PATH=f"{tmp_path / 'tools'}{os.pathsep}{os.environ['PATH']}")
    env["DOUBLES_RAN"] = str(tmp_path / "ran")
    subprocess.run(
        ["sh", "dev/checks/packages.sh", "--silent"],
        cwd=tmp_path,
        env=env,
        check=True,
        timeout=60,
    )
    assert (tmp_path / "ran").read_text().splitlines() == [
        "bun install --cwd claude-code --frozen-lockfile --silent",
        "bun install --cwd newcomer --frozen-lockfile --silent",
        f"node {INSTALL_SCRIPT}",
    ]
