"""Decides what waits now in the work, from its steering and which tasks are under way."""

from __future__ import annotations

from steering import designing, needs, roles, running
from steering.designing import Steering
from steering.record import held_back, plan_due, unplanned
from steering.stages import standing, takes


def due(steering: Steering, begun: set[str]) -> list[str]:
    # Each line's form is also in domain/orchestrator.md, whose steps build to it.
    tasks = _tasks(steering, begun)
    cut = [f"again\t{each['part']}\t{each['name']}" for each in steering.get("cut", [])]
    return [*_asked_first(steering), *_stage(steering), *cut, *tasks]


def _asked_first(steering: Steering) -> list[str]:
    design = ["design"] if designing.is_due(steering) else []
    return [*design, "plan"] if plan_due(steering) else design


def _stage(steering: Steering) -> list[str]:
    stage = standing(steering["flow"])
    if stage is not None and stage["stage"] == "inception":
        # One settled only waits for the plan of its stages.
        return ["inception"] if stage["word"] == "awaited" else []
    # A stage inspected before its plan may lack what the plan adds to it.
    if unplanned(steering):
        return []
    if stage is None:
        return ["ended"]
    left = any(each["stage"] == "inspection" for each in steering["tasks"])
    tried = {"inspector", "uat"} & set(running.ids(steering))
    return ["inspect"] if stage["stage"] == "inspection" and not left and not tried else []


def _tasks(steering: Steering, begun: set[str]) -> list[str]:
    tasks, flow, hold = steering["tasks"], steering["flow"], held_back(steering)
    broken = designing.broken(steering)
    left = {each["id"] for each in tasks}
    made, waiting = [], []
    for each in tasks:
        if each["id"] in running.ids(steering):
            continue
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
