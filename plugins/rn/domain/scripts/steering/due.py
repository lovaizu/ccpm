"""Decides what waits now in the work, from its steering and which tasks are under way."""

from __future__ import annotations

from steering import designing, needs, roles, where
from steering.designing import Steering
from steering.record import held_back, unplanned
from steering.stages import standing, takes


def due(steering: Steering, begun: set[str]) -> list[str]:
    # Each line's form is also in domain/orchestrator.md, whose steps build to it.
    tasks = _tasks(steering, begun)
    end = [f"end\t{_one_line(steering['end'])}"] if "end" in steering else []
    return [*_asked_first(steering), *_stage(steering), *tasks, *end, where.line(steering["flow"])]


def _asked_first(steering: Steering) -> list[str]:
    design = ["design"] if designing.is_due(steering) else []
    unasked = "facts" in steering and "asked" not in steering
    return [*design, "plan"] if unasked and designing.stands(steering) else design


def _stage(steering: Steering) -> list[str]:
    stage = standing(steering["flow"])
    if stage is not None and stage["stage"] == "purpose":
        # One settled only waits for the plan of its stages.
        return ["purpose"] if stage["word"] == "awaited" else []
    # A stage inspected before its plan may lack what the plan adds to it.
    if unplanned(steering):
        return []
    if stage is None:
        return ["ended"]
    left = any(each["stage"] == "inspection" for each in steering["tasks"])
    return ["inspect"] if stage["stage"] == "inspection" and not left else []


def _tasks(steering: Steering, begun: set[str]) -> list[str]:
    tasks, flow, hold = steering["tasks"], steering["flow"], held_back(steering)
    broken = designing.broken(steering)
    left = {each["id"] for each in tasks}
    made, waiting = [], []
    for each in tasks:
        lacked = needs.lacked(each, left)
        # One under way had what it needs as it started, even where an older rn named none.
        if lacked is None and each["id"] in begun:
            lacked = []
        planless = not takes(flow, each["stage"]) or (hold and each["id"] not in begun)
        if each["id"] in broken:
            waiting.append(f"waits\t{each['id']}\tthe design, then its plan")
        elif lacked == [] and planless:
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
