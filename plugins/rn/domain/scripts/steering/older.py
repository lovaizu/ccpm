"""How this rn reads the words that an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

from typing import Any

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}


def read(value: Any) -> Any:
    """Runs before the schema's check, so that check names what's wrong with a value of another
    form."""
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}
