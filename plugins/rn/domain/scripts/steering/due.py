"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from typing import Any

from steering import where
from steering.record import Steering
from steering.stages import standing

# What's due once no task is left in a stage, by the word it waits on: steering moves the work past
# a stage whose word is given or that waits on none.
_WAITS = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering) -> list[str]:
    # Each line's form is also in domain/orchestrator.md, whose steps build to it.
    return [_now(steering), where.told(steering["flow"])]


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
    return f"{_WAITS[stage['word']]}\t{name}"


def _made(task: dict[str, Any]) -> str:
    return f"make\t{task['id']}\t{task['kind']}\t{task.get('next', 'generator')}"
