"""Decides what waits now in the work, from its steering and which tasks are under way."""

from __future__ import annotations

from typing import Any

from steering import designing, needs, roles, running
from steering.designing import Steering
from steering.phases import standing, takes
from steering.record import held_back, plan_due, unplanned


def due(steering: Steering, begun: set[str]) -> list[str]:
    tasks = _tasks(steering, begun)
    cut = [f"cut-off\t{each['part']}\t{each['name']}" for each in steering.get("cut", [])]
    # First, as the user's answer is the slowest of all to come.
    asks = [
        f"ask\t{number}\t{_one_line(each['question'])}\t{_one_line(each['recommended'])}"
        for number, each in enumerate(designing.undecided(steering), 1)
    ]
    first = [*asks, *_tried_first(steering), *_asked_first(steering)]
    return [*first, *_phase(steering), *cut, *tasks]


def _tried_first(steering: Steering) -> list[str]:
    """What the way tries first is known as soon as the way is, so it waits for no plan."""
    way = steering["flow"].get("way")
    if way is None or "begun" in way or steering["tasks"] or steering["flow"].get("at") is None:
        return []
    return [f"first\t{_one_line(way['what'])}"]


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
    made, waiting = [], []
    for each in steering["tasks"]:
        if each["id"] in running.ids(steering):
            continue
        waits = _waits_for(steering, each, each["id"] in begun)
        if waits is None:
            made.append(_free(each))
        else:
            waiting.append(f"waits\t{each['id']}\t{waits}")
    return [*made, *waiting]


def _waits_for(steering: Steering, task: dict[str, Any], begun: bool) -> str | None:
    if task["id"] in designing.broken(steering):
        return "the design, then its plan"
    lacked = needs.lacked(task, {each["id"] for each in steering["tasks"]})
    # One under way had what it needs as it started, even where an older rn named none.
    if lacked is None and begun:
        lacked = []
    if lacked != []:
        return _said(lacked)
    if "coarse" in task:
        return "its division"
    planned = takes(steering["flow"], task["phase"]) and (begun or not held_back(steering))
    return None if planned else "the plan"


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
