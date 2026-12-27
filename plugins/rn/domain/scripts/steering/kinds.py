from __future__ import annotations

from typing import Any

from steering.stages import Flow

_KINDS_MADE_IN = {
    "requirements": ("architecture",),
    "design": ("software-design", "test-design"),
    "development-and-tests": ("code", "test-implementation"),
}
_KINDS_OF_A_PROTOTYPE = ("code",)
_CODE_KINDS_IN_REFACTORING_ORDER = ("software-design", "test-design", "code", "test-implementation")


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    kind = task["kind"]
    if task["stage"] == "refactoring":
        return _refactored_by(flow, kind)
    if task["stage"] == "uat":
        return list(next((made for made in _KINDS_MADE_IN.values() if kind in made), (kind,)))
    stage = next(each for each in flow["stages"] if each["stage"] == task["stage"])
    made = _kinds_made_in(stage)
    return list(made) if kind in made else [kind]


def _refactored_by(flow: Flow, kind: str) -> list[str]:
    if kind != "code":
        return [kind]
    made_in_flow = {each for stage in flow["stages"] for each in _kinds_made_in(stage)}
    return [
        each for each in _CODE_KINDS_IN_REFACTORING_ORDER if each in made_in_flow or each == kind
    ]


def _kinds_made_in(stage: dict[str, Any]) -> tuple[str, ...]:
    made = _KINDS_MADE_IN.get(stage["stage"], ())
    return made + _KINDS_OF_A_PROTOTYPE if stage.get("prototype") else made
