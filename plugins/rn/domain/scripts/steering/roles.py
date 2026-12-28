from __future__ import annotations

from typing import Any

from fault import Wrong

REFACTOR = "refactor"
FIX = "fix"
PLAY = "play"
_ROLE_OF = {PLAY: "evaluator"}

_RUNS = {
    "architecture": ("generator", "fixer"),
    "construction": ("generator", "fixer", "evaluator"),
    "refactoring": ("refactorer", "fixer"),
    "inspection": ("fixer", "generator"),
}


def next_role(task: dict[str, Any]) -> str:
    return str(task.get("next", "generator"))


def role_of(record: str) -> str:
    return _ROLE_OF.get(record, record)


def first(phase: str, told: str | None) -> str:
    runs = _RUNS.get(phase)
    if runs is None:
        raise Wrong(
            f"the {phase} takes no task, as it's the orchestrator's alone; give the task a phase"
            f" of the flow after it: {', '.join(_RUNS)}"
        )
    if told is None:
        return runs[0]
    if told not in runs:
        raise Wrong(
            f"no task in the {phase} starts at the {told}; give it {' or '.join(runs)} as its next"
        )
    return told


def judges_a_refactoring(task: dict[str, Any]) -> bool:
    return str(task.get("entry", "")).endswith(f"-{REFACTOR}")


def after(task: dict[str, Any], record: str, result: dict[str, Any]) -> str | None:
    if result["result"] == "point":
        return "orchestrator"
    if record in ("generator", "refactorer", "fixer") or (record == PLAY and result["hypotheses"]):
        return "evaluator"
    if record == "evaluator" and result["more"]:
        return "orchestrator"
    mends = str(task.get("entry", "")).endswith(f"-{FIX}")
    if "refactor" in task and not mends and not judges_a_refactoring(task):
        return "refactorer"
    return None
