"""The doubles of herdr, claude, and gh that the unit cases of sessions and watch put on the PATH in
their place, as the plugin guide's Each result of a double from a record says. Each answer is one
call's record in recorded/, which says how it was recorded and from which version. herdr's double
makes and removes the worktree with git, as herdr does, and gives the record with its path put as
the worktree it made or opened. A case picks the record of a call by `answer`, of gh's pull request
list for one branch by naming the branch after the call, and reads the calls that came by
`calls`."""

from __future__ import annotations

import functools
import json
import os
import subprocess
import sys
from typing import Any

RECORDED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recorded")
FOLDER = "DOG_OUTSIDE_DOUBLE"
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
_DEFAULTS = {
    "herdr worktree create": "worktree create",
    "herdr agent start": "agent start",
    "herdr agent prompt": "agent prompt",
    "herdr agent get": "agent get, before a turn",
    "herdr worktree remove": "worktree remove",
    "herdr worktree remove --force": (
        "worktree remove --force, of a worktree with a file not committed"
    ),
    "herdr worktree open": "worktree open",
    "claude --bg": "--bg",
    "claude --resume": "--resume --bg, once stopped",
    "claude agents": "agents --json --all, once the turn ended",
    "claude stop": "stop",
    "claude logs": "logs, once the stopped session ended",
    "claude rm": "rm",
    "gh pr list": "pr list --head, none",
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
                # `-S` keeps coverage from loading by its .pth file in site-packages, as a double
                # runs none of dog's code, and loading it at each call took most of the cases' time.
                f.write(
                    f'#!/bin/sh\nexec "{sys.executable}" -S "{os.path.abspath(__file__)}"'
                    f' {program} "$@"\n'
                )
            os.chmod(path, 0o755)
        _write(folder, _ANSWERS, {})
        _write(folder, _CALLS, [])

    def answer(self, call: str, recorded: str) -> None:
        """`call` as `<program> <subcommand>`, such as `herdr agent start`, or as
        `gh pr list <branch>` for one branch's pull request."""
        _write(self.folder, _ANSWERS, {**_read(self.folder, _ANSWERS), call: recorded})

    def forget_calls(self) -> None:
        _write(self.folder, _CALLS, [])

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
    call = f"{call} --force" if "--force" in args else call
    answers = _read(folder, _ANSWERS)
    head = args[args.index("--head") + 1] if "--head" in args else None
    name = answers.get(f"{call} {head}", answers.get(call, _DEFAULTS[call]))
    answer = dict(record(program)["calls"][name])
    if call == "herdr worktree create" and answer["exit"] == 0:
        answer["stdout"] = _made(folder, args, answer["stdout"])
    elif call == "herdr worktree open" and answer["exit"] == 0:
        answer["stdout"] = _opened(folder, args, answer["stdout"])
    elif call.startswith("herdr worktree remove") and answer["exit"] == 0:
        answer["stdout"] = _removed(folder, answer["stdout"], args[4:])
    sys.stdout.write(answer["stdout"])
    sys.stderr.write(answer["stderr"])
    return answer["exit"]


def _made(folder: str, args: list[str], recorded: str) -> str:
    checkout, branch = args[args.index("--cwd") + 1], args[args.index("--branch") + 1]
    worktree = os.path.join(folder, "herdr-worktrees", branch)
    subprocess.run(
        ["git", "-C", checkout, "worktree", "add", "--quiet", worktree, branch], check=True
    )
    _write(folder, _WORKTREES, {WORKSPACE: [checkout, worktree]})
    return recorded.replace(HERDR_WORKTREE, worktree)


def _opened(folder: str, args: list[str], recorded: str) -> str:
    checkout, worktree = args[args.index("--cwd") + 1], args[args.index("--path") + 1]
    _write(folder, _WORKTREES, {WORKSPACE: [checkout, worktree]})
    return recorded.replace(HERDR_WORKTREE, worktree)


def _removed(folder: str, recorded: str, force: list[str]) -> str:
    checkout, worktree = _read(folder, _WORKTREES)[WORKSPACE]
    subprocess.run(["git", "-C", checkout, "worktree", "remove", *force, worktree], check=True)
    return recorded.replace(HERDR_WORKTREE, worktree)


if __name__ == "__main__":
    sys.exit(_run(os.environ[FOLDER], sys.argv[1], sys.argv[2:]))
