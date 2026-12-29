from __future__ import annotations

from collections.abc import Collection
from typing import Any

from steering import designing, findings, needs, roles, running
from steering.designing import Steering
from steering.pending import held_back, plan_due, unplanned
from steering.phases import standing, takes

MERGE = "merge\t"
_PROPOSE = "propose it to the user"
_SIGN_FIRST = "`steering mark <work> signed`, then "


def due(steering: Steering, begun: set[str], lacks: Collection[str] = ()) -> list[str]:
    tasks = _tasks(steering, begun)
    cut = [f"cut-off\t{each['part']}\t{each['name']}" for each in steering.get("cut", [])]
    asks = [
        "\t".join(["ask", str(number), *(_one_line(said) for said in each.values())])
        for number, each in enumerate(designing.undecided(steering), 1)
    ]
    first = [*asks, *_tried_first(steering), *_asked_first(steering)]
    return [*first, *findings.lines(steering), *_phase(steering, lacks), *cut, *tasks]


def _tried_first(steering: Steering) -> list[str]:
    way = steering["flow"].get("way")
    if way is None or "begun" in way or steering["tasks"] or steering["flow"].get("at") is None:
        return []
    return [f"first\t{_one_line(way['what'])}"]


def _asked_first(steering: Steering) -> list[str]:
    design = ["start\tarchitect"] if designing.is_due(steering) else []
    return [*design, "start\tdecomposer"] if plan_due(steering) else design


def _phase(steering: Steering, lacks: Collection[str]) -> list[str]:
    phase = standing(steering["flow"])
    if phase is not None and phase["phase"] == "inception":
        agree = "agree\tthe purpose, the intent, or the way with the user"
        if phase["word"] != "awaited":
            return []
        return [agree, *(_starts(steering, lacks) if _all_made(steering) else [])]
    if unplanned(steering) or (phase is not None and phase["phase"] != "inspection"):
        return []
    if any(each["phase"] == "inspection" for each in steering["tasks"]):
        return []
    return _starts(steering, lacks) if lacks else _merge(steering, signed=phase is None)


def _merge(steering: Steering, signed: bool) -> list[str]:
    if "findings" in steering or running.ids(steering):
        return []
    return [f"{MERGE}{_PROPOSE if signed else _SIGN_FIRST + _PROPOSE}"]


def _all_made(steering: Steering) -> bool:
    began = "planned" in steering or "made" in steering
    return began and not steering["tasks"] and not unplanned(steering)


def _starts(steering: Steering, lacks: Collection[str]) -> list[str]:
    return [f"start\t{each}" for each in lacks if each not in running.ids(steering)]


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
    return " ".join(words.split())
