from __future__ import annotations

from typing import Any

from steering.phases import Flow

_MADE = {
    "architecture": ("software-design", "test-design"),
    "construction": ("code",),
}
_OF_A_TASK_BEFORE_PHASES = "construction"
_OF_CODE_IN_REFACTORING_ORDER = ("software-design", "test-design", "code")


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    kind, phase = task["kind"], task.get("phase", _OF_A_TASK_BEFORE_PHASES)
    if phase == "refactoring":
        return _refactored_by(flow, kind)
    made = _MADE.get(phase, ())
    return list(made) if kind in made else [kind]


def _refactored_by(flow: Flow, kind: str) -> list[str]:
    if kind != "code":
        return [kind]
    made_in_flow = {each for phase in flow["phases"] for each in _MADE.get(phase["phase"], ())}
    return [each for each in _OF_CODE_IN_REFACTORING_ORDER if each in made_in_flow or each == kind]
