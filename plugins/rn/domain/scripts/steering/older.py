from __future__ import annotations

import copy
from typing import Any

from steering import words
from steering.record import solutions

_RENAMED = {"weigh": "orchestrator"}
_KINDS = {"test-implementation": "code"}
_STAGES = {
    "hearing": "inception",
    "requirements": "architecture",
    "design": "architecture",
    "development-and-tests": "construction",
}
_JUDGMENT_ASKED_WITH_NO_WORDS = (
    "their judgment of what the work made in its {}, which rn handed to them before this version"
    " and which they haven't given yet; the work's folder, commits, and pull request show what that"
    " was"
)
_NEEDED = "{}, which task {} has waited for since before this version"
_PHASES_AN_OLDER_RN_WAITED_ON = ("inception", "inspection")


def read(value: Any) -> Any:
    renamed = closed(value)
    of_another_form = renamed is value
    if of_another_form:
        return renamed
    if "flow" in renamed:
        asked_under_its_stages = _awaited(renamed)
        return _awaiting({**renamed, "flow": _flow(renamed["flow"])}, asked_under_its_stages)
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
    return _awaiting(
        flowed, [_JUDGMENT_ASKED_WITH_NO_WORDS.format("making")] if stage == "trying" else []
    )


def _awaiting(steering: dict[str, Any], awaited: list[str]) -> dict[str, Any]:
    return {**steering, "awaited": awaited} if awaited else steering


def _awaited(value: dict[str, Any]) -> list[str]:
    flow = value["flow"]
    if not isinstance(flow, dict) or not isinstance(flow.get("stages"), list):
        return []
    handed = [
        _JUDGMENT_ASKED_WITH_NO_WORDS.format(each.get("stage"))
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
        read["language"] = words.language_of(read.pop("names"))
    return read


def _phases(stages: list[Any]) -> list[Any]:
    read: list[Any] = []
    for each in stages:
        if not isinstance(each, dict) or "stage" not in each:
            read.append(each)
            continue
        phase = {key: held for key, held in each.items() if key not in ("stage", "prototype")}
        phase["phase"] = _STAGES.get(each["stage"], each["stage"])
        if phase["phase"] not in _PHASES_AN_OLDER_RN_WAITED_ON:
            phase.pop("word", None)
        if phase not in read:
            read.append(phase)
    return read


def _course(inspected: bool, tasks_left: bool) -> dict[str, Any]:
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
