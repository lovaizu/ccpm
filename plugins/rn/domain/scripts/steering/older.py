"""How this rn reads what an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

import copy
from typing import Any

from steering.stages import BASIC

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}
# The course that an older rn, with no flow, led each work along once the user agreed to its target
# (the architecture's P7.5) is named in English, each stage as its name reads, as its records hold
# no language of the talk.
_NAMES = {stage: stage.replace("-", " ") for stage in BASIC}
# The words of development and tests, then of the inspection, by the stage that an older rn gave
# the target: before its hand-over, in the user's hands, enough by their word, or inspected.
_WORDS = {
    None: ("awaited", "awaited"),
    "trying": ("handed", "awaited"),
    "enough": ("given", "awaited"),
    "inspected": ("given", "given"),
}


def read(value: Any) -> Any:
    """Runs before the schema's check, so that a value it can't bring into this rn's form, such as
    an older rn's work with no one target, reaches the check as it was, and the check names what
    the orchestrator brings into form."""
    renamed = closed(value)
    # closed gives back a value of another form as the same object.
    if renamed is value or "flow" in renamed:
        return renamed
    opportunities = renamed.get("ost", {}).get("opportunities")
    targets = [each for each in _solutions(opportunities) if each.get("target") is True]
    if len(targets) != 1:
        return renamed
    stage = targets[0].get("stage")
    flowed = copy.deepcopy(renamed)
    for each in _solutions(flowed["ost"]["opportunities"]):
        each.pop("stage", None)
    for each in flowed["tasks"]:
        if isinstance(each, dict):
            each.setdefault("stage", "development-and-tests")
    flowed["flow"] = _course(_WORDS[stage], bool(flowed["tasks"]))
    return flowed


def closed(value: Any) -> Any:
    """Reads closed tasks, and the tasks of a steering."""
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _RENAMED:
        return each
    return {**each, "next": _RENAMED[each["next"]]}


def _solutions(opportunities: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    solutions: list[dict[str, Any]] = []
    for each in opportunities or []:
        solutions += each.get("solutions", []) + _solutions(each.get("children"))
    return solutions


def _course(words: tuple[str, str], tasks_left: bool) -> dict[str, Any]:
    # A task left keeps the work in development and tests, as the older rn made each before what
    # followed.
    stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": words[0]},
        {"stage": "inspection", "word": words[1]},
    ]
    flow: dict[str, Any] = {"stages": stages, "names": dict(_NAMES)}
    waiting = [each["stage"] for each in stages if each["word"] != "given"]
    if tasks_left:
        flow["at"] = "development-and-tests"
    elif waiting:
        flow["at"] = waiting[0]
    return flow
