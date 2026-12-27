"""How this rn reads what an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

import copy
from typing import Any

from steering.record import solutions
from steering.stages import BASIC

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}
# In English, as an older rn's records hold no language of the talk.
_NAMES = {stage: stage.replace("-", " ") for stage in BASIC}
# Those whose end an older rn had wait on the user's word.
_UNWAITED = ("requirements", "development-and-tests")


def read(value: Any) -> Any:
    """Runs before the schema's check, so that a value it can't bring into this rn's form, such as
    an older rn's work with no one target, reaches the check as it was, and the check names what
    the orchestrator brings into form."""
    renamed = closed(value)
    # closed gives back a value of another form as the same object.
    if renamed is value:
        return renamed
    if "flow" in renamed:
        return {**renamed, "flow": _unwaited(renamed["flow"])}
    opportunities = renamed.get("ost", {}).get("opportunities")
    targets = [each for each in solutions(opportunities) if each.get("target") is True]
    if len(targets) != 1:
        return renamed
    stage = targets[0].get("stage")
    flowed = copy.deepcopy(renamed)
    for each in solutions(flowed["ost"]["opportunities"]):
        each.pop("stage", None)
    for each in flowed["tasks"]:
        if isinstance(each, dict):
            each.setdefault("stage", "development-and-tests")
    flowed["flow"] = _course(stage == "inspected", bool(flowed["tasks"]))
    return flowed


def closed(value: Any) -> Any:
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}


def _unwaited(flow: Any) -> Any:
    if not isinstance(flow, dict) or not isinstance(flow.get("stages"), list):
        return flow
    stages = [
        {key: held for key, held in each.items() if key != "word"}
        if isinstance(each, dict) and each.get("stage") in _UNWAITED
        else each
        for each in flow["stages"]
    ]
    return {**flow, "stages": stages}


def _course(inspected: bool, tasks_left: bool) -> dict[str, Any]:
    # A task left keeps the work in development and tests, as the older rn made each before what
    # followed.
    stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests"},
        {"stage": "inspection", "word": "given" if inspected else "awaited"},
    ]
    flow: dict[str, Any] = {"stages": stages, "names": dict(_NAMES)}
    if tasks_left:
        flow["at"] = "development-and-tests"
    elif not inspected:
        flow["at"] = "inspection"
    return flow
