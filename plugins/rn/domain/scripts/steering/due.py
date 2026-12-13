"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from typing import Any

from steering import where
from steering.record import Steering, aimed
from steering.stages import standing

_AFTER = {None: "hand-over", "trying": "trying", "enough": "inspect", "inspected": "ended"}
# In a flow, what's due once no task is left in a stage, by the word it waits on: steering moves the
# work past a stage whose word is given or that waits on none.
_WAITS = {"awaited": "hand-over", "handed": "waiting"}


def due(steering: Steering) -> list[str]:
    """In a flow, one line names what's due, its fields apart by tabs, as the orchestrator's steps
    for each build to it: `hear`, while the hearing waits on the user's agreement to a target and
    its flow; `make <id> <kind> <next>`, the next task of the stage where the work stands;
    `hand-over <stage>`, the stage's deliverables made, its word awaited; `waiting <stage>`, its
    deliverables in the user's hands, the word not yet given; `inspect`, the inspection with no
    finding left to mend, its pass awaited; `ended`, the flow's end. The line for the user follows
    it, last, as the orchestrator passes it on as given."""
    if "flows" in steering:
        return [*_in_flow(steering), where.told(steering["flows"][-1])]
    found = aimed(steering["ost"]["opportunities"])
    if found is None:
        return ["weigh"]
    if steering["tasks"]:
        return [_made(steering["tasks"][0])]
    after = _AFTER[found.get("stage")]
    return [f"{after}\t{found['solution']}" if after in ("hand-over", "trying") else after]


def _in_flow(steering: Steering) -> list[str]:
    flow = steering["flows"][-1]
    stage = standing(flow)
    if stage is None:
        return ["ended"]
    name = stage["stage"]
    if name == "hearing":
        return ["hear"]
    for each in steering["tasks"]:
        if each["stage"] == name:
            return [_made(each)]
    if name == "inspection":
        return ["inspect"]
    return [f"{_WAITS[stage['word']]}\t{name}"]


def _made(task: dict[str, Any]) -> str:
    return f"make\t{task['id']}\t{task['kind']}\t{task.get('next', 'generator')}"
