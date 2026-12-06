"""Decides how this rn reads the words that an older rn wrote in a work's steering and closed
tasks: a task's next weigh, as rn before 0.14.3 named the orchestrator's weighing, is read as
orchestrator, so that each value of next names who takes the task next."""

from __future__ import annotations

from typing import Any

# Each value of a task's next that an older rn wrote, by the value this rn reads it as.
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


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}
