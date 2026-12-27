from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

REPOSITORY = Path(__file__).resolve().parents[4]

RECORDING = '#!/bin/sh\necho "$(basename "$0") $*" >> "$DOUBLES_RAN"\n'


def write_program(path: Path, body: str = RECORDING) -> Path:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(body)
    path.chmod(0o755)
    return path


def copy_from_repository(files: list[str], worktree: Path) -> None:
    for name in files:
        (worktree / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(REPOSITORY / name, worktree / name)


def isolated_git_env() -> dict[str, str]:
    env = {name: value for name, value in os.environ.items() if not name.startswith("GIT_")}
    env["GIT_CONFIG_GLOBAL"] = os.devnull
    env["GIT_CONFIG_NOSYSTEM"] = "1"
    return env


def run(
    argv: list[str], folder: Path | None = None, env: dict[str, str] | None = None
) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        argv, cwd=folder, env=env, check=False, capture_output=True, text=True, timeout=60
    )


def make_repository(folder: Path) -> None:
    for command in (["init", "-q"], ["add", "-A"]):
        subprocess.run(["git", *command], cwd=folder, env=isolated_git_env(), check=True)
