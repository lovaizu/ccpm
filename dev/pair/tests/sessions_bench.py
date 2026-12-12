"""How sessions' cases stand in for the user's computer: GitHub's lovaizu/shop as a bare repository
in the case's own folder, the user's checkout of it, pair's data folder, and herdr and claude as
the doubles of outside_double.py on the PATH."""

from __future__ import annotations

import io
import json
import os
import subprocess
import threading
from typing import Any, NamedTuple

from outside_double import Double, record
from private_bench import BRANCH, SHOP
from records.command import Outside
from sessions.command import main

WORD = "/rn:up #12"


class Bench(NamedTuple):
    github: str
    checkout: str
    data: str
    double: Double


def bench(folder: str) -> Bench:
    github = os.path.join(folder, "github")
    bare = os.path.join(github, f"{SHOP}.git")
    os.makedirs(bare)
    git(bare, "init", "--quiet", "--bare", "--initial-branch=main")
    checkout = os.path.join(folder, "work", "shop")
    git(folder, "clone", "--quiet", bare, checkout)
    git(checkout, "commit", "--quiet", "--allow-empty", "--message", "first")
    git(checkout, "push", "--quiet", "origin", "main")
    git(checkout, "remote", "set-head", "origin", "main")
    data = os.path.join(folder, "data", "pair-ccpm")
    return Bench(github, checkout, data, Double(os.path.join(folder, "double")))


def environ(bench: Bench, herdr: bool, **more: str) -> dict[str, str]:
    given = {"CLAUDE_PLUGIN_DATA": bench.data, **more}
    return {**given, "HERDR_ENV": "1"} if herdr else given


def sessions(
    environ: dict[str, str], *argv: str, given: str = "", github: str = ""
) -> tuple[int, str, str]:
    """On the computer named desktop, whose records reach the private repository on `github`."""
    return main(list(argv), io.StringIO(given), Outside(environ, "desktop.local", github))


def start(bench: Bench, herdr: bool) -> tuple[int, str, str]:
    return sessions(
        environ(bench, herdr), "session", "start", SHOP, BRANCH, bench.checkout, given=WORD
    )


# Far longer than a notice takes to reach a wait, so that a case whose notice never comes fails,
# not hangs.
_WAIT_SECONDS = 10


class Waiting(threading.Thread):
    """`notice wait` run as pair's conversation runs it, in the background."""

    def __init__(self, environ: dict[str, str]) -> None:
        super().__init__(daemon=True)
        self.environ = environ
        self.answer: tuple[int, str, str] | None = None
        self.start()

    def run(self) -> None:
        self.answer = sessions(self.environ, "notice", "wait")

    def given(self) -> tuple[int, str, str]:
        self.join(_WAIT_SECONDS)
        if self.answer is None:
            raise AssertionError("no notice reached the wait")
        return self.answer


def hook_input(event: str, cwd: str, **more: Any) -> str:
    return json.dumps({**record("claude")["hook inputs"][event], "cwd": cwd, **more})


def git(folder: str, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)
    return done.stdout.strip()
