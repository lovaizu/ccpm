"""How sessions' cases stand in for the user's computer: GitHub's lovaizu/shop and the private
repository as bare repositories in the case's own folder, the user's checkout of lovaizu/shop, dog's
data folder, where the piece lovaizu/shop 12-invoice-csv runs and dog's session is named, and herdr
and claude as the doubles of outside_double.py on the PATH."""

from __future__ import annotations

import io
import json
import os
import subprocess
from typing import NamedTuple

import pytest
from clock import Clock
from outside_double import FOLDER, Double
from private_bench import BRANCH, KNOWLEDGE, REPOSITORY, SHOP, records
from private_bench import github as private_github
from records.command import Outside
from sessions.command import main

REQUEST = "#12, as the user said: the invoices go out as CSV too."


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
    made = Bench(folder, github, checkout, data, double)
    private_github(folder)
    ready(outside(made, False))
    return made


def ready(desktop: Outside) -> None:
    """dog's data folder of the desktop, where dog's session is named and the piece runs."""
    for argv, given in (
        (("repository", "name", REPOSITORY), ""),
        (("session", "name", "dog on desktop"), ""),
        (("knowledge", "keep"), KNOWLEDGE),
        (("piece", "take", SHOP, BRANCH), ""),
    ):
        records(desktop, *argv, given=given)


def outside(bench: Bench, herdr: bool) -> Outside:
    """The desktop, as each script takes it from outside."""
    return Outside(environ(bench, herdr), "desktop.local", bench.github)


def text(bench: Bench) -> str:
    """The piece's text, as records gives it."""
    return records(outside(bench, False), "piece", "text", SHOP, BRANCH)[1]


def start_given(
    bench: Bench, request: str | None = REQUEST, options: list[str] | None = None
) -> str:
    """What dog's orchestrator gives `session start`: the piece's text as records gives it, the
    request of a piece whose session never started, and the options that claude starts with."""
    held = {"request": request, "text": text(bench), "options": options}
    return json.dumps({name: each for name, each in held.items() if each is not None})


def first_word(bench: Bench) -> str:
    """rn's start with the request and the piece's text, as the session gets it."""
    return f"/rn:up {REQUEST}\n\n{text(bench)}"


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


def sessions(
    bench: Bench, herdr: bool, *argv: str, given: str = "", clock: Clock | None = None
) -> tuple[int, str, str]:
    """On the computer named desktop, with a clock that the case gives, or one that never waits."""
    return main(list(argv), io.StringIO(given), outside(bench, herdr), clock or NO_WAIT)


def start(
    bench: Bench, herdr: bool, request: str | None = REQUEST, options: list[str] | None = None
) -> tuple[int, str, str]:
    argv = ("session", "start", SHOP, BRANCH, bench.checkout)
    return sessions(bench, herdr, *argv, given=start_given(bench, request, options))


def _never(_: float) -> None:
    raise AssertionError("sessions paused, where it should have gone on")


NO_WAIT = Clock(lambda: 0.0, _never)


def git(folder: str, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)
    return done.stdout.strip()
