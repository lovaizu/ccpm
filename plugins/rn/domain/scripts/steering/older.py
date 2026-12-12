"""Decides how this rn reads what an older rn wrote in a work's steering and closed tasks: a task's
next weigh, as an older rn named the orchestrator's weighing, is read as orchestrator, so that each
value of next names who takes the task next; and a task's refactor that an older rn gave before the
target was enough is read away, so that the work goes on in this rn's flow, which refactors only
once the target is enough."""

from __future__ import annotations

from typing import Any

from steering.record import Steering, aimed

_RENAMED = {"weigh": "orchestrator"}


def read(value: Any) -> Any:
    """A steering or the closed tasks, as `json.load` gives them, in this rn's words.

    Takes: the JSON as it lies in the file, which its schema hasn't checked yet.
    Gives: a copy in which each task's next that an older rn wrote is this rn's, weigh as
    orchestrator; the value as it is where it holds no list of tasks, for its schema's check to
    name what's wrong.
    Changes: nothing.
    Refuses: nothing.
    """
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def read_checked(steering: Steering) -> Steering:
    """A steering that its schema passed, in this rn's flow.

    Takes: the steering, as `read` gave it and its schema passed it.
    Gives: the steering as it is where its target is enough, as this rn gives a refactor only
    then; else a copy in which each task holds no refactor, and each whose next is refactorer
    takes orchestrator next, for its weighing to close it, as an older rn gave each task its
    refactor before the target was enough.
    Changes: nothing.
    Refuses: nothing.
    """
    if (aimed(steering["ost"]["opportunities"]) or {}).get("stage") == "enough":
        return steering
    return {**steering, "tasks": [_unrefactored(each) for each in steering["tasks"]]}


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}


def _unrefactored(each: dict[str, Any]) -> dict[str, Any]:
    kept = {key: value for key, value in each.items() if key != "refactor"}
    if kept.get("next") == "refactorer":
        kept["next"] = "orchestrator"
    return kept
