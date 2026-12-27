from __future__ import annotations

import copy
from typing import Any

from steering.record import solutions
from steering.stages import BASIC

_NEXT_BY_AN_OLDER_RNS_NAME = {"weigh": "orchestrator"}
_ENGLISH_NAMES = {stage: stage.replace("-", " ") for stage in BASIC}
_WORDS_BY_OLDER_TARGET_STAGE = {
    None: ("awaited", "awaited"),
    "trying": ("handed", "awaited"),
    "enough": ("given", "awaited"),
    "inspected": ("given", "given"),
}


def read(value: Any) -> Any:
    if not _has_a_list_of_tasks(value):
        return value
    renamed = closed(value)
    if "flow" in renamed:
        return renamed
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
    flowed["flow"] = _course(_WORDS_BY_OLDER_TARGET_STAGE[stage], bool(flowed["tasks"]))
    return flowed


def closed(value: Any) -> Any:
    if not _has_a_list_of_tasks(value):
        return value
    tasks = [_task(each) for each in value["tasks"]]
    return {**value, "tasks": tasks}


def _has_a_list_of_tasks(value: Any) -> bool:
    return isinstance(value, dict) and isinstance(value.get("tasks"), list)


def _task(each: Any) -> Any:
    if not isinstance(each, dict) or each.get("next") not in _NEXT_BY_AN_OLDER_RNS_NAME:
        return each
    return {**each, "next": _NEXT_BY_AN_OLDER_RNS_NAME[each["next"]]}


def _course(words: tuple[str, str], tasks_left: bool) -> dict[str, Any]:
    stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": words[0]},
        {"stage": "inspection", "word": words[1]},
    ]
    flow: dict[str, Any] = {"stages": stages, "names": dict(_ENGLISH_NAMES)}
    waiting = [each["stage"] for each in stages if each["word"] != "given"]
    if tasks_left:
        flow["at"] = "development-and-tests"
    elif waiting:
        flow["at"] = waiting[0]
    return flow
