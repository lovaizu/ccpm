"""How dog's scripts run git on a folder, and which of its failures stop them."""

from __future__ import annotations

import program
from fault import CantRun
from program import Ran


def run(folder: str, *args: str) -> Ran:
    return program.run(["git", *args], cwd=folder)


def must(folder: str, *args: str) -> str:
    ran = run(folder, *args)
    if ran.code:
        # git tells some failures on stdout, such as the files where a rebase conflicts.
        said = f"{ran.out}{ran.said}".strip()
        raise CantRun(f"git {' '.join(args)} in {folder} failed: {said}")
    return ran.out


def has(folder: str, ref: str) -> bool:
    return run(folder, "rev-parse", "--verify", "--quiet", ref).code == 0
