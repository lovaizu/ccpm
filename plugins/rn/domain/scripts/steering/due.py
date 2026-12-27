"""Decides what waits now in the work, from its steering and which tasks are under way."""

from __future__ import annotations

from typing import Any

from steering import needs, roles, where
from steering.record import Steering, held_back, unplanned
from steering.stages import Flow, standing, takes

# Only these two, as steering moves the work past a stage whose word is given or that waits on none.
_WAITS = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering, begun: set[str]) -> list[str]:
    # Each line's form is also in domain/orchestrator.md, whose steps build to it.
    plan = ["plan"] if held_back(steering) else []
    tasks = _tasks(steering["tasks"], steering["flow"], held_back(steering), begun)
    end = [f"end\t{_one_line(steering['end'])}"] if "end" in steering else []
    return [*plan, *_stage(steering), *tasks, *end, where.line(steering["flow"])]


def _stage(steering: Steering) -> list[str]:
    stage = standing(steering["flow"])
    if stage is not None and stage["stage"] == "hearing":
        return ["hear"]
    # A stage handed over or inspected before its plan may lack what the plan adds to it.
    if unplanned(steering):
        return []
    if stage is None:
        return ["ended"]
    name = stage["stage"]
    if any(each["stage"] == name for each in steering["tasks"]):
        return []
    if name == "inspection":
        return ["inspect"]
    return [f"{_WAITS[stage['word']]}\t{name}"]


def _tasks(tasks: list[dict[str, Any]], flow: Flow, hold: bool, begun: set[str]) -> list[str]:
    left = {each["id"] for each in tasks}
    made, waiting = [], []
    for each in tasks:
        lacked = needs.lacked(each, left)
        # One under way had what it needs as it started, even where an older rn named none.
        if lacked is None and each["id"] in begun:
            lacked = []
        planless = not takes(flow, each["stage"]) or (hold and each["id"] not in begun)
        if lacked == [] and planless:
            waiting.append(f"waits\t{each['id']}\tthe plan")
        elif lacked == []:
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
    return _one_line("; ".join(said))


def _one_line(words: str) -> str:
    # A line each, whatever breaks or tabs the words hold.
    return " ".join(words.split())
