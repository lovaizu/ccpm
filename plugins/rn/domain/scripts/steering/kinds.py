"""Which kinds' best practices a task's role is given, by the stage that the task belongs to."""

from __future__ import annotations

from typing import Any

from steering.stages import Flow

# Each kind apart, as each deliverable of a stage is made by its own kind's best practice.
_MADE = {
    "requirements": ("architecture",),
    "design": ("software-design", "test-design"),
    "development-and-tests": ("code", "test-implementation"),
}
_PROTOTYPE = ("code",)
# In the order that the refactoring takes their best practices, as it refactors the code by each
# that the flow made it by.
_OF_CODE = ("software-design", "test-design", "code", "test-implementation")


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    kind = task["kind"]
    if task["stage"] == "refactoring":
        return _refactored_by(flow, kind)
    # A task started at an open hearing names a stage that the flow doesn't hold yet.
    stage = next(
        (each for each in flow["stages"] if each["stage"] == task["stage"]),
        {"stage": task["stage"]},
    )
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
