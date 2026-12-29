from __future__ import annotations

import copy
from typing import Any

from steering import designing, phases, words
from steering.designing import Steering
from steering.pending import with_fact

_KEPT_ACROSS_AIMS = (
    "end",
    "planned",
    "facts",
    "asked",
    "design",
    "redesign",
    "running",
    "cut",
    "asks",
    "awaited",
    "untold",
    "made",
    "inspected",
    "findings",
)
_OF_ONE_TARGET = ("judged", "mended", "remedied", "left", "untidied")


def taken_in(steering: Steering | None, aim: dict[str, Any]) -> Steering:
    held = steering or {}
    told: Steering = {}
    tree = aim.get("ost", held.get("ost"))
    if tree is not None:
        told["ost"] = copy.deepcopy(tree)
    purpose = aim.get("purpose", held.get("purpose"))
    if purpose is not None:
        told["purpose"] = copy.deepcopy(purpose)
    told["tasks"] = copy.deepcopy(held.get("tasks", []))
    told["decisions"] = list(aim["decisions"])
    if "flow" in aim:
        words.checked(aim["flow"])
    told["flow"] = phases.heard(held.get("flow"), aim.get("flow"))
    goes_on = "at" in held.get("flow", {})
    keeps = [*_KEPT_ACROSS_AIMS, *(_OF_ONE_TARGET if goes_on else ())]
    told.update({key: copy.deepcopy(held[key]) for key in keeps if key in held})
    if held.get("purpose") != told.get("purpose"):
        told["untold"] = True
        told = designing.with_fact(told, "an aim changed the purpose")
    changed = _changed(held, told)
    return with_fact(told, f"an aim changed {', '.join(changed)}") if changed else told


def of_the_user_gone(held: Steering | None, told: Steering) -> list[str]:
    before = (held or {}).get("decisions", [])
    return [each for each in before if each not in told["decisions"] and "user" in each]


def _changed(held: Steering, told: Steering) -> list[str]:
    parts = {
        "the tree": (held.get("ost"), told.get("ost")),
        "the flow's phases": (_taken_phases(held), _taken_phases(told)),
    }
    return [name for name, (before, after) in parts.items() if before != after]


def _taken_phases(steering: Steering) -> list[str]:
    phases = steering.get("flow", {}).get("phases", [])
    return [each["phase"] for each in phases[1:]]
