"""How sessions' cases stand in for the user's computer: GitHub's lovaizu/shop and the private
repository as bare repositories in the case's own folder, the user's checkout of lovaizu/shop, dog's
data folder, where the piece lovaizu/shop 12-invoice-csv runs and dog's session is named, and herdr
and claude as the doubles of outside_double.py on the PATH."""

from __future__ import annotations

import io
import json
import os
import subprocess
from typing import Callable, NamedTuple

import pytest
from clock import Clock
from command_line import Outside
from outside_double import FOLDER, Double, record
from private_bench import BRANCH, KNOWLEDGE, REPOSITORY, SHOP, records
from private_bench import github as private_github
from sessions.command import main

STOP = "/rn:dn"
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
    set_up_data(outside(made, False))
    return made


def set_up_data(desktop: Outside) -> None:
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


def ready(bench: Bench, herdr: bool, branch: str = BRANCH) -> tuple[int, str, str]:
    return sessions(bench, herdr, "session", "ready", SHOP, branch, bench.checkout)


def start(
    bench: Bench, herdr: bool, request: str | None = REQUEST, options: list[str] | None = None
) -> tuple[int, str, str]:
    argv = ("session", "start", SHOP, BRANCH, bench.checkout)
    return sessions(bench, herdr, *argv, given=start_given(bench, request, options))


def run_piece(bench: Bench, herdr: bool) -> str:
    """The piece's session started in the worktree that session ready made, as /dog:up leaves it,
    with the calls that made it forgotten, so that a case reads those of its own When alone."""
    ready(bench, herdr)
    started = start(bench, herdr)
    assert started[0] == 0, started
    bench.double.forget_calls()
    return started[1].rstrip("\n")


def _never(_: float) -> None:
    raise AssertionError("sessions paused, where it should have gone on")


NO_WAIT = Clock(lambda: 0.0, _never)


def git(folder: str, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)
    return done.stdout.strip()


class Waits:
    """The clock of a case: each pause moves the time on by what it paused, and takes the case's
    next step, such as the session's push, after which the stop looks again."""

    def __init__(self, steps: list[Callable[[], None]]) -> None:
        self.now = 1797087113.0
        self.steps = steps
        self.paused: list[float] = []

    def clock(self) -> Clock:
        return Clock(lambda: self.now, self._pause)

    def _pause(self, seconds: float) -> None:
        self.paused.append(seconds)
        self.now += seconds
        if self.steps:
            self.steps.pop(0)()


def shows(shop: Bench, herdr: str, claude: str) -> Callable[[], None]:
    """What each tool shows of the session from then on, by the names of its records."""

    def show() -> None:
        shop.double.answer("herdr agent get", herdr)
        shop.double.answer("claude agents", claude)

    return show


def turn_begins(shop: Bench) -> Callable[[], None]:
    return shows(shop, "agent get, while the turn runs", "agents --json --all, while the turn runs")


def turn_ends(shop: Bench, made: Callable[[], None] = lambda: None) -> Callable[[], None]:
    """The end of the session's turn, with what the turn made."""
    show = shows(
        shop,
        "agent get, once the turn ended out of the user's sight",
        "agents --json --all, once the turn ended",
    )

    def end() -> None:
        made()
        show()

    return end


def session_pushes(worktree: str) -> Callable[[], None]:
    """The session's push of rn's records, as rn's stop makes it."""

    def push() -> None:
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", "where the piece stands")
        git(worktree, "push", "--quiet", "origin", BRANCH)

    return push


def stop(shop: Bench, herdr: bool, waits: Waits) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "stop", SHOP, BRANCH, clock=waits.clock())


def stopped_piece(shop: Bench, herdr: bool) -> str:
    """The piece's worktree that `session stop` kept, after its session pushed rn's records, with
    the piece taken here again, as /dog:dn and the next /dog:up leave it for `session start`."""
    worktree = run_piece(shop, herdr)
    stop(shop, herdr, Waits([turn_begins(shop), turn_ends(shop, session_pushes(worktree))]))
    desktop = outside(shop, False)
    records(desktop, "piece", "stop", SHOP, BRANCH)
    records(desktop, "piece", "take", SHOP, BRANCH)
    return worktree


def pushed_elsewhere(shop: Bench, folder: str) -> str:
    """A commit that another computer pushed to the piece's branch, as its HEAD there."""
    other = os.path.join(folder, "other")
    git(folder, "clone", "--quiet", "--branch", BRANCH, shop.github + f"/{SHOP}.git", other)
    git(other, "commit", "--quiet", "--allow-empty", "--message", "made on the laptop")
    git(other, "push", "--quiet", "origin", BRANCH)
    return git(other, "rev-parse", "HEAD")


def branches(shop: Bench) -> list[str]:
    return git(shop.checkout, "branch", "--format=%(refname:short)").split("\n")


def github_branches(shop: Bench) -> list[str]:
    return git(_bare(shop), "branch", "--format=%(refname:short)").split("\n")


def github_deletes(shop: Bench, branch: str) -> None:
    """The branch deleted at its pull request's merge, as a repository of GitHub's may be set."""
    git(_bare(shop), "branch", "--quiet", "-D", branch)


def github_holds_pull(shop: Bench, branch: str, recorded: str, number: int, commit: str) -> None:
    """The branch's pull request, as gh's record of one of that number tells it, whose commits
    GitHub keeps under refs/pull/ once the branch is gone."""
    git(_bare(shop), "update-ref", f"refs/pull/{number}/head", commit)
    shop.double.answer(f"gh pr list {branch}", recorded)


def _bare(shop: Bench) -> str:
    return os.path.join(shop.github, f"{SHOP}.git")


def hook_input(cwd: str) -> str:
    """Claude Code's input of SessionStart at a clear, as recorded, in the case's folder."""
    return json.dumps({**record("claude")["hook inputs"]["SessionStart"], "cwd": cwd})
