"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from typing import Any

from steering import roles, where
from steering.record import Steering
from steering.stages import standing

# Only these two, as steering moves the work past a stage whose word is given or that waits on none.
_WAITS = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering) -> list[str]:
    # domain/orchestrator.md's steps build to these lines' forms, so a change of one changes it too.
    tasks = steering["tasks"]
    return [
        *_stage_word(steering),
        *[_made(each) for each in tasks if "waits_for" not in each],
        *[_waiting(each) for each in tasks if "waits_for" in each],
        where.line(steering["flow"]),
    ]


def _stage_word(steering: Steering) -> list[str]:
    stage = standing(steering["flow"])
    if stage is None:
        return ["ended"]
    name = stage["stage"]
    # The hearing goes on beside its tasks, as the user's agreement alone ends it.
    if name == "hearing":
        return ["hear"]
    if any(each["stage"] == name for each in steering["tasks"]):
        return []
    if name == "inspection":
        return ["inspect"]
    return [f"{_WAITS[stage['word']]}\t{name}"]


def _made(task: dict[str, Any]) -> str:
    return f"make\t{task['id']}\t{task['kind']}\t{roles.next_role(task)}"


def _waiting(task: dict[str, Any]) -> str:
    # A line break or a tab in the words would split the line or its fields.
    awaited = [" ".join(each.split()) for each in task["waits_for"]]
    return "\t".join(["wait", task["id"], task["kind"], *awaited])
