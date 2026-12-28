from __future__ import annotations

import fcntl
import functools
import json
import os
import signal
import sys
from typing import Any

RECORDED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recorded")
RECORDS = ("claude-2.1.332.jsonl", "claude-manual.jsonl")
DONE = "done: the work's first run ends with no error"
RESUMED = "done: a run that goes on in the same conversation by --resume ends with no error"
NO_CONVERSATION = "stopped: --resume names a conversation that isn't there"
LIMIT = "stopped: the usage limit, exit 1"
LIMIT_EXIT_0 = "stopped: the usage limit, exit 0"
NO_IS_ERROR = "stopped: exit 0 with a result that doesn't say is_error"
KILLED_BY_SIGNAL_WITH_NO_RECORD = "killed"
SESSION_ID = "6b538ff6-84dd-497c-9d36-7d705fb56125"
LIMIT_TEXT = "You've hit your limit · resets 4am (Asia/Tokyo)"
NO_CONVERSATION_TEXT = "No conversation found with session ID: 00000000-0000-4000-8000-000000000000"
FOLDER = "OVERNIGHT_CLAUDE_DOUBLE"
_ANSWERS = "answers.json"
_CALLS = "calls.jsonl"
_LOCK_FOR_RUNS_AT_ONCE = "lock"
_ANY = ""
_SKIP_COVERAGE_LOADING_THAT_SLOWS_EACH_CALL = "-S"


@functools.cache
def _events() -> dict[str, dict[str, Any]]:
    events: dict[str, dict[str, Any]] = {}
    for record in RECORDS:
        with open(os.path.join(RECORDED, record), encoding="utf-8") as f:
            for line in f:
                event = json.loads(line)
                events[event["event"]] = event
    return events


class Double:
    def __init__(self, folder: str) -> None:
        self.folder = folder
        self.path = os.path.join(folder, "bin")
        os.makedirs(self.path)
        claude = os.path.join(self.path, "claude")
        with open(claude, "w", encoding="utf-8") as f:
            script = os.path.abspath(__file__)
            flag = _SKIP_COVERAGE_LOADING_THAT_SLOWS_EACH_CALL
            f.write(f'#!/bin/sh\nexec "{sys.executable}" {flag} "{script}" "$@"\n')
        os.chmod(claude, 0o755)
        self.answer()

    def answer(self, *events: str) -> None:
        self._write({_ANY: list(events)})

    def answer_in(self, work_dir: str, *events: str) -> None:
        with open(os.path.join(self.folder, _ANSWERS), encoding="utf-8") as f:
            answers = json.load(f)
        answers[work_dir] = list(events)
        self._write(answers)

    def _write(self, answers: dict[str, list[str]]) -> None:
        with open(os.path.join(self.folder, _ANSWERS), "w", encoding="utf-8") as f:
            json.dump(answers, f)

    def calls(self) -> list[dict[str, Any]]:
        path = os.path.join(self.folder, _CALLS)
        if not os.path.exists(path):
            return []
        with open(path, encoding="utf-8") as f:
            return [json.loads(line) for line in f]


def _run(folder: str) -> int:
    call = {
        "args": sys.argv[1:],
        "stdin": sys.stdin.read(),
        "cwd": os.getcwd(),
        "sid": os.getsid(0),
    }
    with open(os.path.join(folder, _LOCK_FOR_RUNS_AT_ONCE), "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        with open(os.path.join(folder, _ANSWERS), encoding="utf-8") as f:
            answers = json.load(f)
        calls = os.path.join(folder, _CALLS)
        before = []
        if os.path.exists(calls):
            with open(calls, encoding="utf-8") as f:
                before = [json.loads(line)["cwd"] for line in f]
        with open(calls, "a", encoding="utf-8") as f:
            f.write(json.dumps(call) + "\n")
    key = call["cwd"] if call["cwd"] in answers else _ANY
    count = sum(1 for cwd in before if (cwd if cwd in answers else _ANY) == key)
    if count >= len(answers[key]):
        sys.stderr.write(f"claude double: no answer for run {count + 1}\n")
        return 1
    name = answers[key][count]
    if name == KILLED_BY_SIGNAL_WITH_NO_RECORD:
        os.kill(os.getpid(), signal.SIGKILL)
    event = _events()[name]
    sys.stdout.write(event["stdout"])
    sys.stderr.write(event["stderr"])
    return event["exit"]


if __name__ == "__main__":
    sys.exit(_run(os.environ[FOLDER]))
