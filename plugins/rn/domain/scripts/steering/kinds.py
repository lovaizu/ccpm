"""Which kinds' best practices a task's role is given, by the phase that the task belongs to."""

from __future__ import annotations

from typing import Any

from steering.phases import Flow

# Each kind apart, as each deliverable of a phase is made by its own kind's best practice.
_MADE = {
    "architecture": ("software-design", "test-design"),
    "construction": ("code", "test-implementation"),
}
# In the order that the refactoring takes their best practices, as it refactors the code by each
# that the flow made it by.
_OF_CODE = ("software-design", "test-design", "code", "test-implementation")


def given(flow: Flow, task: dict[str, Any]) -> list[str]:
    kind = task["kind"]
    if task["phase"] == "refactoring":
        return _refactored_by(flow, kind)
    made = _MADE.get(task["phase"], ())
    return list(made) if kind in made else [kind]


def _refactored_by(flow: Flow, kind: str) -> list[str]:
    if kind != "code":
        return [kind]
    made_in_flow = {each for phase in flow["phases"] for each in _MADE.get(phase["phase"], ())}
    return [each for each in _OF_CODE if each in made_in_flow or each == kind]
