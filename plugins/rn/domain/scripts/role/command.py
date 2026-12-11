"""Decides what rn's hook does once one of rn's roles ends, so that no instruction to a role or
restart of it holds what must happen every time. The roles of other tasks keep it waiting on
nothing but the moment another such hook writes the steering, as roles of different tasks run side
by side."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from typing import Any

import form
from fault import Answer, Wrong
from place import WorkPlace, of_folder
from repository import trial
from steering import closed, older, record, rounds

USAGE = "usage: role ended   (Claude Code's input of SubagentStop on stdin)\n"
# The roles of rn that write a result, as Claude Code names a plugin's agent in `agent_type`.
_ROLES = {"generator", "refactorer", "evaluator", "fixer"}


def main(argv: Sequence[str], given: str, plugin_root: str) -> Answer:
    """`role ended`'s answer to Claude Code's input of SubagentStop, which does nothing for an agent
    other than rn's roles that write a result. The role's Round or Fix is the one whose result the
    last line of its reply names by its absolute path, as Claude Code tells the hook nothing else of
    the work that the role served. 2 where that line names none, or a result there leaves its
    schema, changing nothing, so that Claude Code keeps the role going with the message until it
    holds; else the task moves on by the result, and the Round's or Fix's trial folder goes."""
    if list(argv) != ["ended"]:
        return 2, "", USAGE
    hook = json.loads(given)
    role = str(hook.get("agent_type") or "").split(":")[-1]
    if role not in _ROLES:
        return 0, "", ""
    name = rounds.RESULTS[role][0]
    served = _served(str(hook.get("last_assistant_message") or ""), name)
    if served is None:
        says = (
            f"end your reply with the absolute path of the {name} you wrote, alone on its last line"
        )
        return 2, "", f"role: {says}, as your Output says\n"
    work, entry = served
    schemas = os.path.join(plugin_root, "domain", "schemas")
    try:
        results = rounds.results(entry, schemas)
    except Wrong as why:
        return 2, "", f"role: {why}\n"
    _moved(work, entry, results, schemas)
    trial.removed(work, entry)
    return 0, "", ""


def _served(reply: str, name: str) -> tuple[WorkPlace, str] | None:
    lines = reply.strip().splitlines()
    path = lines[-1].strip().strip("`") if lines else ""
    entry = os.path.dirname(path)
    tasks = os.path.dirname(os.path.dirname(entry))
    named = os.path.isabs(path) and os.path.basename(path) == name
    if not named or os.path.basename(tasks) != "tasks" or not os.path.isfile(path):
        return None
    try:
        return of_folder(os.sep, os.path.dirname(tasks)), entry
    except Wrong:
        return None


def _moved(work: WorkPlace, entry: str, results: dict[str, dict[str, Any]], schemas: str) -> None:
    with _alone(work):
        held = _steering(work, schemas)
        # A work with no steering is before its first aim, with no task to move on.
        if held is None:
            return
        steering, completed = record.moved(held, _by_task(held, entry, results))
        closed.added(work, completed, schemas)
        if steering != held:
            with open(work.steering, "w", encoding="utf-8") as f:
                json.dump(steering, f, indent=2, ensure_ascii=False)
                f.write("\n")


def _by_task(
    steering: dict[str, Any], entry: str, results: dict[str, dict[str, Any]]
) -> dict[str, dict[str, dict[str, Any]]]:
    task = os.path.basename(os.path.dirname(entry))
    named = os.path.basename(entry)
    # A Round or Fix that its task has moved past holds results of a step already taken, which
    # would move the task on from where it stands now.
    current = any(each["id"] == task and each.get("entry") == named for each in steering["tasks"])
    return {task: results} if current else {}


@contextmanager
def _alone(work: WorkPlace) -> Iterator[None]:
    # Roles of different tasks end at the same moment, and each hook writes back the whole steering
    # and closed tasks it read, so the later would undo the earlier's move. The lock is on the
    # work's folder itself, as a lock file in it would go into the pull request with the work.
    folder = os.open(work.folder, os.O_RDONLY)
    try:
        fcntl.flock(folder, fcntl.LOCK_EX)
        yield
    finally:
        os.close(folder)


def _steering(work: WorkPlace, schemas: str) -> dict[str, Any] | None:
    if not os.path.isfile(work.steering):
        return None
    return form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )
