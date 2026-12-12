"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from steering import where
from steering.record import Steering, aimed

_AFTER = {None: "hand-over", "trying": "trying", "enough": "inspect", "inspected": "ended"}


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
        each = steering["tasks"][0]
        return [f"make\t{each['id']}\t{each['kind']}\t{each.get('next', 'generator')}"]
    after = _AFTER[found.get("stage")]
    return [f"{after}\t{found['solution']}" if after in ("hand-over", "trying") else after]


def _in_flow(steering: Steering) -> list[str]:
    raise NotImplementedError("due.due")
