"""Which kinds' best practices a task's role is given, by the stage that the task belongs to."""

from __future__ import annotations

from typing import Any

from steering.stages import Flow

# The kinds that each stage makes in one task, as each of its deliverables is made by its own
# kind's best practice. The requirements make code too where they keep a prototype.
_MADE = {
    "requirements": ("architecture",),
    "design": ("software-design", "test-design"),
    "development-and-tests": ("code", "test-implementation"),
}
_PROTOTYPE = ("code",)
# The kinds whose deliverables lay out, make, or test the code, in the order that the refactoring
# takes their best practices, by each of which it refactors the code that the flow made by it.
_OF_CODE = ("software-design", "test-design", "code", "test-implementation")


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    kind = task["kind"]
    if task["stage"] == "refactoring":
        return _refactored_by(flow, kind)
    stage = next(each for each in flow["stages"] if each["stage"] == task["stage"])
    made = _made(stage)
    return list(made) if kind in made else [kind]


def _refactored_by(flow: Flow, kind: str) -> list[str]:
    if kind != "code":
        return [kind]
    made_in_flow = {each for stage in flow["stages"] for each in _made(stage)}
    return [each for each in _OF_CODE if each in made_in_flow or each == kind]


def _made(stage: dict[str, Any]) -> tuple[str, ...]:
    made = _MADE.get(stage["stage"], ())
    return made + _PROTOTYPE if stage.get("prototype") else made
