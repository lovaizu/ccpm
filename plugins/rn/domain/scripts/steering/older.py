"""How this rn reads what an older rn wrote in a work's steering and closed tasks."""

from __future__ import annotations

import copy
from typing import Any

from steering import words
from steering.record import solutions

# An older rn named the orchestrator's weighing `weigh`, while each value of next now names who
# takes the task next.
_RENAMED = {"weigh": "orchestrator"}
# An older rn made the tests of code by a kind apart, which the code's best practice now takes in.
_KINDS = {"test-implementation": "code"}
# What an older rn called each phase, which it called a stage. The architecture holds what its
# requirements settled, and the plan has the least tried early, as its prototype was.
_STAGES = {
    "hearing": "inception",
    "requirements": "architecture",
    "design": "architecture",
    "development-and-tests": "construction",
}
# Said to the orchestrator, as the older record holds no words of what it asked.
_JUDGE = (
    "their judgment of what the work made in its {}, which rn handed to them before this version"
    " and which they haven't given yet; the work's folder, commits, and pull request show what that"
    " was"
)
_NEEDED = "{}, which task {} has waited for since before this version"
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
        # Taken before the stages go, as nothing in this rn's flow says that the user was asked.
        return _awaiting({**renamed, "flow": _flow(renamed["flow"])}, _awaited(renamed))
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
    return _awaiting(flowed, [_JUDGE.format("making")] if stage == "trying" else [])


def _awaiting(steering: dict[str, Any], awaited: list[str]) -> dict[str, Any]:
    return {**steering, "awaited": awaited} if awaited else steering


def _awaited(value: dict[str, Any]) -> list[str]:
    """What the user was asked for and hasn't answered: a stage in their hands, and each need of a
    task that no task meets."""
    flow = value["flow"]
    if not isinstance(flow, dict) or not isinstance(flow.get("stages"), list):
        return []
    handed = [
        _JUDGE.format(each.get("stage"))
        for each in flow["stages"]
        if isinstance(each, dict) and each.get("word") == "handed"
    ]
    waiting: dict[str, list[str]] = {}
    for task in value["tasks"]:
        needs = task.get("needs") if isinstance(task, dict) else None
        for need in needs if isinstance(needs, list) else []:
            if isinstance(need, dict) and "task" not in need and "what" in need:
                waiting.setdefault(str(need["what"]), []).append(str(task.get("id")))
    return [*handed, *(_NEEDED.format(what, ", ".join(ids)) for what, ids in waiting.items())]


def closed(value: Any) -> Any:
    if not isinstance(value, dict) or not isinstance(value.get("tasks"), list):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _task(each: Any) -> Any:
    if not isinstance(each, dict):
        return each
    read = dict(each)
    if read.get("kind") in _KINDS:
        read["kind"] = _KINDS[read["kind"]]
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
