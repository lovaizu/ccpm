"""Decides what waits now in the work, from its steering and which tasks are under way."""

from __future__ import annotations

from typing import Any

from steering import designing, needs, roles, running
from steering.designing import Steering
from steering.phases import standing, takes
from steering.record import held_back, plan_due, unplanned


def due(steering: Steering, begun: set[str]) -> list[str]:
    tasks = _tasks(steering, begun)
    cut = [f"again\t{each['part']}\t{each['name']}" for each in steering.get("cut", [])]
    return [*_asked_first(steering), *_phase(steering), *cut, *tasks]


def _asked_first(steering: Steering) -> list[str]:
    design = ["start\tarchitect"] if designing.is_due(steering) else []
    return [*design, "start\tdecomposer"] if plan_due(steering) else design


def _phase(steering: Steering) -> list[str]:
    phase = standing(steering["flow"])
    if phase is not None and phase["phase"] == "inception":
        # One settled only waits for the plan of its phases.
        agree = "agree\tthe purpose, the intent, or the way with the user"
        return [agree] if phase["word"] == "awaited" else []
    # A phase inspected before its plan may lack what the plan adds to it.
    if unplanned(steering):
        return []
    if phase is None:
        return ["merge\tpropose it to the user"]
    left = any(each["phase"] == "inspection" for each in steering["tasks"])
    if phase["phase"] != "inspection" or left:
        return []
    runs = running.ids(steering)
    # Each is due until the inspection is signed, as the record can't tell whether it ended well.
    return [f"start\t{each}" for each in ("inspector", "acceptance-tester") if each not in runs]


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
        planless = not takes(flow, each["phase"]) or (hold and each["id"] not in begun)
        if each["id"] in broken:
            waiting.append(f"waits\t{each['id']}\tthe design, then its plan")
        elif lacked == [] and planless:
            waiting.append(f"waits\t{each['id']}\tthe plan")
        elif lacked == []:
            made.append(_free(each))
        else:
            waiting.append(f"waits\t{each['id']}\t{_said(lacked)}")
    return [*made, *waiting]


def _free(task: dict[str, Any]) -> str:
    role, said = roles.next_role(task), _one_line(task.get("name", task["task"]))
    if role == "orchestrator":
        return f"weigh\t{task['id']}\t{said}"
    return f"start\t{task['id']}\t{role}\t{said}"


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
