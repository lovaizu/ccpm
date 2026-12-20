"""How sessions' cases stand in for the user's computer: GitHub's lovaizu/shop as a bare repository
in the case's own folder, the user's checkout of it, dog's data folder, and herdr and claude as the
doubles of outside_double.py on the PATH."""

from __future__ import annotations

import io
import os
import subprocess
from typing import NamedTuple

import pytest
from outside_double import FOLDER, Double
from private_bench import BRANCH, SHOP
from records.command import Outside
from sessions.command import main

WORD = "/rn:up #12"


class Bench(NamedTuple):
    folder: str
    github: str
    checkout: str
    data: str
    double: Double


def bench(folder: str, monkeypatch: pytest.MonkeyPatch) -> Bench:
    github = os.path.join(folder, "github")
    bare = os.path.join(github, f"{SHOP}.git")
    os.makedirs(bare)
    git(bare, "init", "--quiet", "--bare", "--initial-branch=main")
    checkout = os.path.join(folder, "work", "shop")
    git(folder, "clone", "--quiet", bare, checkout)
    git(checkout, "commit", "--quiet", "--allow-empty", "--message", "first")
    git(checkout, "push", "--quiet", "origin", "main")
    git(checkout, "remote", "set-head", "origin", "main")
    data = os.path.join(folder, "data", "dog-ccpm")
    double = Double(os.path.join(folder, "double"))
    monkeypatch.setenv("PATH", double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, double.folder)
    return Bench(folder, github, checkout, data, double)


def own_worktree(bench: Bench, branch: str) -> str:
    """Where sessions makes the worktree of lovaizu/shop's branch, where no tool makes it."""
    return os.path.join(bench.data, "worktrees", "lovaizu", "shop", branch)


def herdr_worktree(bench: Bench, branch: str) -> str:
    return os.path.join(bench.double.folder, "herdr-worktrees", branch)


def calls(bench: Bench) -> list[tuple[str, list[str]]]:
    return [(call["program"], call["args"]) for call in bench.double.calls()]


def environ(bench: Bench, herdr: bool) -> dict[str, str]:
    given = {"CLAUDE_PLUGIN_DATA": bench.data}
    return {**given, "HERDR_ENV": "1"} if herdr else given


def sessions(environ: dict[str, str], *argv: str, given: str = "") -> tuple[int, str, str]:
    """On the computer named desktop."""
    return main(list(argv), io.StringIO(given), Outside(environ, "desktop.local", ""))


def start(bench: Bench, herdr: bool) -> tuple[int, str, str]:
    return sessions(
        environ(bench, herdr), "session", "start", SHOP, BRANCH, bench.checkout, given=WORD
    )


def git(folder: str, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)
    return done.stdout.strip()
