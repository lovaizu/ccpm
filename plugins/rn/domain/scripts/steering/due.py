from __future__ import annotations

from typing import Any

from steering import roles, where
from steering.record import Steering
from steering.stages import standing

_DUE_WHILE_THE_WORD_IS_NOT_GIVEN = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering) -> list[str]:
    return [_now(steering), where.line(steering["flow"])]


def _now(steering: Steering) -> str:
    stage = standing(steering["flow"])
    if stage is None:
        return "ended"
    name = stage["stage"]
    if name == "hearing":
        return "hear"
    for each in steering["tasks"]:
        if each["stage"] == name:
            return _made(each)
    if name == "inspection":
        return "inspect"
    return f"{_DUE_WHILE_THE_WORD_IS_NOT_GIVEN[stage['word']]}\t{name}"


def _made(task: dict[str, Any]) -> str:
    return f"make\t{task['id']}\t{task['kind']}\t{roles.next_role(task)}"
