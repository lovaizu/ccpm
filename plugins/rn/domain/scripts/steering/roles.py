"""Which role takes a task next in each stage of the flow, as the user agreed each stage's roles."""

from __future__ import annotations

from typing import Any

from fault import Wrong

# A fixer's mend closes its task in any stage, and the hearing is the orchestrator's alone.
_RUNS = {
    "requirements": ("generator", "fixer"),
    "design": ("generator", "fixer"),
    "development-and-tests": ("generator", "fixer"),
    "refactoring": ("refactorer", "fixer"),
    "uat": ("generator", "fixer"),
    "inspection": ("fixer",),
}
# Not the requirements, whose made Round the user reads first.
_TRIED = ("design", "development-and-tests", "uat")


def next_role(task: dict[str, Any]) -> str:
    return str(task.get("next", "generator"))


def first(stage: str, told: str | None) -> str:
    runs = _RUNS.get(stage)
    if runs is None:
        raise Wrong(
            f"the {stage} takes no task, as it's the orchestrator's alone; give the task a stage"
            f" of the flow after it: {', '.join(_RUNS)}"
        )
    if told is None:
        return runs[0]
    if told not in runs:
        raise Wrong(
            f"no task in the {stage} starts at the {told}; give it {' or '.join(runs)} as its next"
        )
    return told


def after(task: dict[str, Any], role: str, result: dict[str, Any]) -> str | None:
    """A task that names a refactor goes to its refactorer once its trial finds it good, as an
    older rn refactored each task's deliverables once they settled, and its records hold such tasks
    part way; in a flow, only the refactoring's tasks name one."""
    if result["result"] == "point":
        return "orchestrator"
    if role == "generator" and task["stage"] in _TRIED:
        return "evaluator"
    if role == "evaluator" and result["more"]:
        return "orchestrator"
    if role == "evaluator" and "refactor" in task:
        return "refactorer"
    return None
