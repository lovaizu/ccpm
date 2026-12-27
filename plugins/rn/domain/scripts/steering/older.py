"""How this rn reads what an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

import copy
from typing import Any

from steering.record import solutions

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}
# What an older rn called each stage. The architecture holds what its requirements settled, and the
# plan has the least tried early, as its prototype was.
_STAGES = {
    "hearing": "purpose",
    "requirements": "architecture",
    "design": "architecture",
    "development-and-tests": "making",
}
# In English, as an older rn's records name no language of the talk, or stages that are no more.
ENGLISH = {
    "purpose": "Purpose and intent",
    "architecture": "Architecture",
    "making": "Making and testing",
    "refactoring": "Refactoring",
    "inspection": "Inspection",
    "left-out": "left out",
}
# Those whose end waits on a word, as an older rn had more of them wait on the user's.
_WAITED = ("purpose", "inspection")


def read(value: Any) -> Any:
    """Runs before the schema's check, so that a value it can't bring into this rn's form, such as
    an older rn's work with no one target, reaches the check as it was, and the check names what
    the orchestrator brings into form."""
    renamed = closed(value)
    # closed gives back a value of another form as the same object.
    if renamed is value:
        return renamed
    if "flow" in renamed:
        return {**renamed, "flow": _flow(renamed["flow"])}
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
            each.setdefault("stage", "making")
    flowed["flow"] = _course(stage == "inspected", bool(flowed["tasks"]))
    return flowed


def closed(value: Any) -> Any:
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict):
        return each
    read = dict(each)
    if read.get("next") in _RENAMED:
        read["next"] = _RENAMED[read["next"]]
    if read.get("stage") in _STAGES:
        read["stage"] = _STAGES[read["stage"]]
    return read


def _flow(flow: Any) -> Any:
    if not isinstance(flow, dict) or not isinstance(flow.get("stages"), list):
        return flow
    read = {**flow, "stages": _stages(flow["stages"])}
    if read.get("at") in _STAGES:
        read["at"] = _STAGES[read["at"]]
    if isinstance(read.get("names"), dict) and "hearing" in read["names"]:
        read["names"] = dict(ENGLISH)
    return read


def _stages(stages: list[Any]) -> list[Any]:
    read: list[Any] = []
    for each in stages:
        if not isinstance(each, dict) or each.get("stage") not in _STAGES:
            read.append(each)
            continue
        stage = {**each, "stage": _STAGES[each["stage"]]}
        stage.pop("prototype", None)
        if stage["stage"] not in _WAITED:
            stage.pop("word", None)
        if stage not in read:
            read.append(stage)
    return read


def _course(inspected: bool, tasks_left: bool) -> dict[str, Any]:
    # A task left keeps the work in the making, as the older rn made each before what
    # followed.
    stages = [
        {"stage": "purpose", "word": "given"},
        {"stage": "making"},
        {"stage": "inspection", "word": "given" if inspected else "awaited"},
    ]
    flow: dict[str, Any] = {"stages": stages, "names": dict(ENGLISH)}
    if tasks_left:
        flow["at"] = "making"
    elif not inspected:
        flow["at"] = "inspection"
    return flow
