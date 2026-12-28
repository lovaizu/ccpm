"""What a task needs before it can start, and whether it has it."""

from __future__ import annotations

from graphlib import CycleError, TopologicalSorter
from typing import Any

from fault import Wrong


def checked(tasks: list[dict[str, Any]], completed: set[str]) -> None:
    """So that no task waits on what can never come."""
    needed: dict[str, list[str]] = {each["id"]: [] for each in tasks}
    for each in tasks:
        for need in each["needs"]:
            giver = need.get("task")
            if giver in needed:
                needed[each["id"]].append(giver)
            elif giver is not None and giver not in completed:
                raise Wrong(
                    f"task {each['id']} needs {need['what']!r} from task {giver}, which is"
                    " canceled or never was; name the task that gives it now, or leave the task"
                    " out of the need"
                )
    try:
        TopologicalSorter(needed).prepare()
    except CycleError as error:
        # graphlib lists each before the one that needs it.
        circle = " needs ".join(reversed(error.args[1]))
        raise Wrong(
            f"the needs go round in a circle: task {circle}; name in each only what another gives"
            " before it"
        ) from None


def lacked(task: dict[str, Any], left: set[str]) -> list[dict[str, str]] | None:
    """None where the task's needs aren't named, as a record of an older rn holds none."""
    if "needs" not in task:
        return None
    return [each for each in task["needs"] if "task" not in each or each["task"] in left]
