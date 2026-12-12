"""The doubles of herdr, claude, and gh that the unit cases of sessions and ci put on the PATH in
their place, as the plugin guide's Each result of a double from a record says. Each answer is one
call's record in recorded/, of herdr 0.9.5, Claude Code 2.1.346, and gh 2.106.1. herdr's double
makes and removes the worktree with git, as herdr does, and gives the record with its path put as
the worktree it made. A case picks the record of a call by `answer`, and reads the calls that came
by `calls`."""

from __future__ import annotations

import functools
import json
import os
import subprocess
import sys
from typing import Any

from pair_files import SCRIPTS

RECORDED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recorded")
FOLDER = "PAIR_OUTSIDE_DOUBLE"
RECORDS = {
    "herdr": "herdr-0.9.5.json",
    "claude": "claude-code-2.1.346.json",
    "gh": "gh-2.106.1.json",
}
# The paths that the records hold, which the double puts as those of the case.
HERDR_WORKTREE = "/home/kiyo/.herdr/worktrees/shop/12-invoice-csv"
SESSION_ID = "ae3a82bb-780c-474b-af11-072f7ddbf921"
SHORT_ID = "ae3a82bb"
WORKSPACE = "w8"
PANE = "w8:p1"
_ANSWERS = "answers.json"
_CALLS = "calls.jsonl"
_WORKTREES = "worktrees.json"
_HOOKED = "hooked"
_PROMPTS = {"herdr agent prompt", "claude --bg", "claude --resume"}
_DEFAULTS = {
    "herdr worktree create": "worktree create",
    "herdr agent start": "agent start",
    "herdr agent prompt": "agent prompt",
    "herdr worktree remove": "worktree remove",
    "claude --bg": "--bg",
    "claude agents": "agents --json --all, once the turn ended",
    "claude stop": "stop",
    "claude rm": "rm",
    "claude --resume": "--resume --bg, once stopped",
    "gh pr list": "pr list",
    "gh api rate_limit": "api rate_limit",
}


@functools.cache
def record(program: str) -> dict[str, Any]:
    with open(os.path.join(RECORDED, RECORDS[program]), encoding="utf-8") as f:
        return json.load(f)


class Double:
    def __init__(self, folder: str) -> None:
        self.folder = folder
        self.path = os.path.join(folder, "bin")
        os.makedirs(self.path)
        for program in RECORDS:
            path = os.path.join(self.path, program)
            with open(path, "w", encoding="utf-8") as f:
                f.write(
                    f'#!/bin/sh\nexec "{sys.executable}" "{os.path.abspath(__file__)}"'
                    f' {program} "$@"\n'
                )
            os.chmod(path, 0o755)
        _write(folder, _ANSWERS, {})
        _write(folder, _CALLS, [])

    def answer(self, call: str, recorded: str) -> None:
        """`call` as `<program> <subcommand>`, such as `herdr agent start`."""
        _write(self.folder, _ANSWERS, {**_read(self.folder, _ANSWERS), call: recorded})

    def hooked(self) -> None:
        """Claude Code runs pair's notice hook at each prompt that it takes, as it does where pair
        is loaded, with the environment of the case."""
        _write(self.folder, _ANSWERS, {**_read(self.folder, _ANSWERS), _HOOKED: True})

    def calls(self) -> list[dict[str, Any]]:
        return _read(self.folder, _CALLS)


def _read(folder: str, name: str) -> Any:
    with open(os.path.join(folder, name), encoding="utf-8") as f:
        return json.load(f)


def _write(folder: str, name: str, value: Any) -> None:
    # Whole at once, as a case may change an answer while sessions runs the double.
    path = os.path.join(folder, name)
    with open(path + ".writing", "w", encoding="utf-8") as f:
        json.dump(value, f)
    os.replace(path + ".writing", path)


def _run(folder: str, program: str, args: list[str]) -> int:
    _write(
        folder,
        _CALLS,
        [*_read(folder, _CALLS), {"program": program, "args": args, "cwd": os.getcwd()}],
    )
    call = f"{program} {args[0]}" if args[0].startswith("-") else f"{program} {' '.join(args[:2])}"
    call = call if call in _DEFAULTS else f"{program} {args[0]}"
    answers = _read(folder, _ANSWERS)
    name = answers.get(call, _DEFAULTS[call])
    answer = dict(record(program)["calls"][name])
    if call == "herdr worktree create" and answer["exit"] == 0:
        answer["stdout"] = _made(folder, args, answer["stdout"])
    elif call == "herdr worktree remove" and answer["exit"] == 0:
        answer["stdout"] = _removed(folder, answer["stdout"])
    if answers.get(_HOOKED) and call in _PROMPTS and answer["exit"] == 0:
        _prompted(folder, call)
    sys.stdout.write(answer["stdout"])
    sys.stderr.write(answer["stderr"])
    return answer["exit"]


def _prompted(folder: str, call: str) -> None:
    cwd = _read(folder, _WORKTREES)[WORKSPACE][1] if call.startswith("herdr") else os.getcwd()
    given = {**record("claude")["hook inputs"]["UserPromptSubmit"], "cwd": cwd}
    hook = [sys.executable, os.path.join(SCRIPTS, "sessions"), "notice", "keep"]
    subprocess.run(hook, input=json.dumps(given), text=True, check=False, capture_output=True)


def _made(folder: str, args: list[str], recorded: str) -> str:
    checkout, branch = args[args.index("--cwd") + 1], args[args.index("--branch") + 1]
    worktree = os.path.join(folder, "herdr-worktrees", branch)
    subprocess.run(
        ["git", "-C", checkout, "worktree", "add", "--quiet", worktree, branch], check=True
    )
    _write(folder, _WORKTREES, {WORKSPACE: [checkout, worktree]})
    return recorded.replace(HERDR_WORKTREE, worktree)


def _removed(folder: str, recorded: str) -> str:
    checkout, worktree = _read(folder, _WORKTREES)[WORKSPACE]
    subprocess.run(["git", "-C", checkout, "worktree", "remove", worktree], check=True)
    return recorded.replace(HERDR_WORKTREE, worktree)


if __name__ == "__main__":
    sys.exit(_run(os.environ[FOLDER], sys.argv[1], sys.argv[2:]))
