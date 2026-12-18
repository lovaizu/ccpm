"""How sessions' cases stand in for the user's computer: GitHub's lovaizu/shop as a bare repository
in the case's own folder, the user's checkout of it, pair's data folder, herdr and claude as the
doubles of outside_double.py on the PATH, and Claude Code's run of pair's notice hook."""

from __future__ import annotations

import io
import json
import os
import subprocess
import threading
import time
from typing import Any, Callable, NamedTuple

import pytest
from outside_double import FOLDER, Double, record
from private_bench import BRANCH, REPOSITORY, SHOP, records
from records.command import Outside
from sessions.command import main

WORD = "/rn:up #12"
# What records says to the desktop's session of a piece that the laptop took meanwhile.
TAKEN_BY_LAPTOP = f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop."
# What Claude Code tells the notice hook of a turn that ends with a background subagent running.
SUBAGENT_RUNNING = [
    {"id": "a1", "type": "subagent", "status": "running", "description": "generator"}
]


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
    data = os.path.join(folder, "data", "pair-ccpm")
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


class Running(threading.Thread):
    """sessions run as pair's conversation runs it, in the background."""

    def __init__(self, environ: dict[str, str], *argv: str) -> None:
        super().__init__(daemon=True)
        self.environ = environ
        self.argv = argv
        self.answer: tuple[int, str, str] | None = None
        self.start()

    def run(self) -> None:
        self.answer = sessions(self.environ, *self.argv)

    def given(self) -> tuple[int, str, str]:
        self.join(_WAIT_SECONDS)
        if self.answer is None:
            raise AssertionError(f"sessions {' '.join(self.argv)} never ended")
        return self.answer


class Waiting(Running):
    """`notice wait`, which ends with the first notices that come."""

    def __init__(self, environ: dict[str, str]) -> None:
        super().__init__(environ, "notice", "wait")

    def given(self) -> tuple[int, str, str]:
        """What the wait printed, less the ids that the ledger gives, which the ledger's cases
        check."""
        code, printed, said = super().given()
        lines = [json.loads(line) for line in printed.splitlines()]
        kept = "".join(
            json.dumps({key: value for key, value in each.items() if key != "id"}) + "\n"
            for each in lines
        )
        return code, kept, said


def hook_input(event: str, cwd: str, **more: Any) -> str:
    return json.dumps({**record("claude")["hook inputs"][event], "cwd": cwd, **more})


def hooked(bench: Bench) -> dict[str, str]:
    """What Claude Code gives pair's hook, pair's data folder, where the user named their private
    repository."""
    given = environ(bench, False)
    records(Outside(given, "desktop.local", ""), "repository", "name", REPOSITORY)
    return given


def keep(bench: Bench, github: str, event: str, cwd: str, **more: Any) -> tuple[int, str, str]:
    """Claude Code's run of pair's notice hook at `event` in the session that runs in `cwd`, on the
    desktop, with the transcript as recorded where the case gives none."""
    if "transcript_path" not in more:
        more["transcript_path"] = transcript(bench, "transcript.jsonl")
    given = hook_input(event, cwd, **more)
    return sessions(hooked(bench), "notice", "keep", given=given, github=github)


# What the recorded reply used: 2 tokens of input, 52024 written to the cache, and 4 of output.
RECORDED_TOKENS = 52030


def ended(waits: bool) -> dict[str, Any]:
    """The notice of a turn's end whose last reply is the recorded one."""
    return {
        "repository": SHOP,
        "branch": BRANCH,
        "turn": "end",
        "waits": waits,
        "message": "ready",
        "said": ["ready"],
        "context_tokens": RECORDED_TOKENS,
        "large": False,
    }


def transcript(bench: Bench, name: str, *replies: dict[str, int]) -> str:
    """Claude Code's transcript of a session, a turn as recorded for each of `replies`, whose
    reply's use of the context takes the counts given, or one turn as recorded where none is."""
    path = os.path.join(bench.folder, name)
    turn = record("claude")["transcript, of a turn that ended"]
    entries = [_with_usage(entry, usage) for usage in replies or ({},) for entry in turn]
    with open(path, "w", encoding="utf-8") as f:
        f.writelines(json.dumps(entry) + "\n" for entry in entries)
    return path


def _with_usage(entry: dict[str, Any], usage: dict[str, int]) -> dict[str, Any]:
    if entry["type"] != "assistant":
        return entry
    message = entry["message"]
    return {**entry, "message": {**message, "usage": {**message["usage"], **usage}}}


def until(holds: Callable[[], bool]) -> None:
    """Waits for what another thread or program does, failing the case where it never comes."""
    deadline = time.monotonic() + _WAIT_SECONDS
    while not holds():
        if time.monotonic() > deadline:
            raise AssertionError("what the case waits for never came")
        time.sleep(0.05)


def git(folder: str, *args: str) -> str:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=True)
    return done.stdout.strip()
