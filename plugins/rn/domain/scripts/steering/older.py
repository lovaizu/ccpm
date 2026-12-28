"""How this rn reads what an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

import copy
from typing import Any

from steering import words
from steering.record import solutions

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}
# What an older rn called each phase, which it called a stage. The architecture holds what its
# requirements settled, and the plan has the least tried early, as its prototype was.
_STAGES = {
    "hearing": "inception",
    "requirements": "architecture",
    "design": "architecture",
    "development-and-tests": "construction",
}
# Those whose end waits on a word, as an older rn had more of them wait on the user's.
_WAITED = ("inception", "inspection")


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
            each.setdefault("phase", "construction")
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
    if "stage" in read:
        stage = read.pop("stage")
        read["phase"] = _STAGES.get(stage, stage)
    return read


def _flow(flow: Any) -> Any:
    if not isinstance(flow, dict) or not isinstance(flow.get("stages"), list):
        return flow
    read: dict[str, Any] = {**flow, "phases": _phases(flow["stages"])}
    del read["stages"]
    if read.get("at") in _STAGES:
        read["at"] = _STAGES[read["at"]]
    if isinstance(read.get("names"), dict):
        read["language"] = words.spoken(read.pop("names"))
    return read


def _phases(stages: list[Any]) -> list[Any]:
    read: list[Any] = []
    for each in stages:
        if not isinstance(each, dict) or "stage" not in each:
            read.append(each)
            continue
        phase = {key: held for key, held in each.items() if key not in ("stage", "prototype")}
        phase["phase"] = _STAGES.get(each["stage"], each["stage"])
        if phase["phase"] not in _WAITED:
            phase.pop("word", None)
        if phase not in read:
            read.append(phase)
    return read


def _course(inspected: bool, tasks_left: bool) -> dict[str, Any]:
    # A task left keeps the work in the construction, as the older rn made each before the rest.
    phases = [
        {"phase": "inception", "word": "given"},
        {"phase": "construction"},
        {"phase": "inspection", "word": "given" if inspected else "awaited"},
    ]
    flow: dict[str, Any] = {"phases": phases, "language": "en"}
    if tasks_left:
        flow["at"] = "construction"
    elif not inspected:
        flow["at"] = "inspection"
    return flow
