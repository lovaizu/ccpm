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
    """Reads a steering. Runs before the schema's check, so that check names what's wrong with a
    value of another form, such as an older rn's work whose facts don't settle where it stands in
    its course, which then takes a hand of the orchestrator's."""
    renamed = closed(value)
    if renamed is value or "flow" in renamed:
        return renamed
    targets = [each for each in _solutions(renamed.get("ost")) if each.get("target") is True]
    stage = targets[0].get("stage") if len(targets) == 1 else "unsettled"
    if not isinstance(stage, (str, type(None))) or stage not in _WORDS:
        return renamed
    flowed = copy.deepcopy(renamed)
    for each in _solutions(flowed["ost"]):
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


def _solutions(found: Any) -> list[dict[str, Any]]:
    held = found.get("opportunities") if isinstance(found, dict) else None
    solutions: list[dict[str, Any]] = []
    for each in held if isinstance(held, list) else []:
        if not isinstance(each, dict):
            continue
        listed = each.get("solutions")
        solutions += [s for s in listed if isinstance(s, dict)] if isinstance(listed, list) else []
        solutions += _solutions({"opportunities": each.get("children")})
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
