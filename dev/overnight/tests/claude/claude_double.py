"""The double of `claude` that overnight's unit cases put on the PATH in its place. It answers each
run, in turn, from one line of a record in recorded/: Claude Code 2.1.332's runs of `claude -p
--output-format json` that end with no error, first and by `--resume`, and one that resumes a
conversation that isn't there; and, of Claude Code's result form and its message, a run stopped by
the usage limit, with exit 1 and with exit 0, and a run that exits 0 with a result that doesn't say
is_error; as the plugin guide's Each result of a double from a
record says. A run past the answers it was given fails with exit 1, naming itself, so that a body
that runs claude once too often shows it.

A case makes it by `Double(folder)`, gives it the answers by `answer`, and, for the runs in one
folder, by `answer_in`, as works in other folders run at once in any order, and reads each run it
was asked by `calls`. It keeps its state in the folder, which the environment variable
OVERNIGHT_CLAUDE_DOUBLE names to each run."""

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
# The answers the double gives, by the start of each record's event.
DONE = "done: the work's first run ends with no error"
RESUMED = "done: a run that goes on in the same conversation by --resume ends with no error"
NO_CONVERSATION = "stopped: --resume names a conversation that isn't there"
LIMIT = "stopped: the usage limit, exit 1"
LIMIT_EXIT_0 = "stopped: the usage limit, exit 0"
NO_IS_ERROR = "stopped: exit 0 with a result that doesn't say is_error"
# Not a record: the run is killed by a signal, as the system does to a process it stops, so that
# claude gives no word.
KILLED = "killed"
# Not a record: the run exits 0 and prints JSON that isn't an object, a form of answer that
# overnight doesn't know.
NOT_AN_OBJECT = "not an object"
# The conversation that every record's run went on in.
SESSION_ID = "6b538ff6-84dd-497c-9d36-7d705fb56125"
# The result that the records of the usage limit hold.
LIMIT_TEXT = "You've hit your limit · resets 4am (Asia/Tokyo)"
NO_CONVERSATION_TEXT = "No conversation found with session ID: 00000000-0000-4000-8000-000000000000"
# The variable that names the double's folder to each run.
FOLDER = "OVERNIGHT_CLAUDE_DOUBLE"
_ANSWERS = "answers.json"
_CALLS = "calls.jsonl"
# The file whose lock lets one run at a time take its answer, as runs in other folders come at once.
_LOCK = "lock"
# The key of the answers of the runs in a folder that `answer_in` names none for.
_ANY = ""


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
    """The double in `folder`, with the `claude` that runs it in `folder`/bin, which `path` gives
    to put first on the PATH."""

    def __init__(self, folder: str) -> None:
        self.folder = folder
        self.path = os.path.join(folder, "bin")
        os.makedirs(self.path)
        claude = os.path.join(self.path, "claude")
        with open(claude, "w", encoding="utf-8") as f:
            f.write(f'#!/bin/sh\nexec "{sys.executable}" "{os.path.abspath(__file__)}" "$@"\n')
        os.chmod(claude, 0o755)
        self.answer()

    def answer(self, *events: str) -> None:
        """Has the next runs answer with `events`, one each, in order, and forgets the answers that
        `answer_in` gave."""
        self._write({_ANY: list(events)})

    def answer_in(self, work_dir: str, *events: str) -> None:
        """Has the runs in `work_dir` answer with `events`, one each, in order, apart from the runs
        in other folders."""
        with open(os.path.join(self.folder, _ANSWERS), encoding="utf-8") as f:
            answers = json.load(f)
        answers[work_dir] = list(events)
        self._write(answers)

    def _write(self, answers: dict[str, list[str]]) -> None:
        with open(os.path.join(self.folder, _ANSWERS), "w", encoding="utf-8") as f:
            json.dump(answers, f)

    def calls(self) -> list[dict[str, Any]]:
        """Each run it was asked, in order: its `args`, its `stdin`, its `cwd`, and its `sid`, the
        session of processes it ran in."""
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
    with open(os.path.join(folder, _LOCK), "a", encoding="utf-8") as lock:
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
    if name == KILLED:
        os.kill(os.getpid(), signal.SIGKILL)
    if name == NOT_AN_OBJECT:
        sys.stdout.write("[]\n")
        return 0
    event = _events()[name]
    sys.stdout.write(event["stdout"])
    sys.stderr.write(event["stderr"])
    return event["exit"]


if __name__ == "__main__":
    sys.exit(_run(os.environ[FOLDER]))
