"""Decides how this rn reads the words that an older rn wrote in a work's steering and closed
tasks: a task's next weigh, as an older rn named the orchestrator's weighing, is read as
orchestrator, so that each value of next names who takes the task next."""

from __future__ import annotations

from typing import Any

_RENAMED = {"weigh": "orchestrator"}


def read(value: Any) -> Any:
    """Takes the JSON before its schema's check, so a value of another form passes as it is, for
    that check to name what's wrong."""
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}
