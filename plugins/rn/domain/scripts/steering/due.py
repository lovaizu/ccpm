"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from typing import Any

from steering import needs, roles, where
from steering.record import Steering
from steering.stages import standing

# Only these two, as steering moves the work past a stage whose word is given or that waits on none.
_WAITS = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering) -> list[str]:
    # Each line's form is also in domain/orchestrator.md, whose steps build to it.
    return [*_stage(steering), *_tasks(steering["tasks"]), where.line(steering["flow"])]


def _stage(steering: Steering) -> list[str]:
    stage = standing(steering["flow"])
    if stage is None:
        return ["ended"]
    name = stage["stage"]
    if name == "hearing":
        return ["hear"]
    if any(each["stage"] == name for each in steering["tasks"]):
        return []
    if name == "inspection":
        return ["inspect"]
    return [f"{_WAITS[stage['word']]}\t{name}"]


def _tasks(tasks: list[dict[str, Any]]) -> list[str]:
    left = {each["id"] for each in tasks}
    made, waiting = [], []
    for each in tasks:
        lacked = needs.lacked(each, left)
        if lacked == []:
            made.append(f"make\t{each['id']}\t{each['kind']}\t{roles.next_role(each)}")
        else:
            waiting.append(f"waits\t{each['id']}\t{_said(lacked)}")
    return [*made, *waiting]


def _said(lacked: list[dict[str, str]] | None) -> str:
    if lacked is None:
        return "its needs aren't named yet"
    said = [
        f"{each['what']} (from task {each['task']})" if "task" in each else each["what"]
        for each in lacked
    ]
    # A line each, whatever breaks or tabs the words hold.
    return " ".join("; ".join(said).split())
