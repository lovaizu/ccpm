"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from steering import where
from steering.record import Steering, aimed

_AFTER = {None: "hand-over", "trying": "trying", "enough": "inspect", "inspected": "ended"}


def due(steering: Steering) -> list[str]:
    """In a flow, the last line is the one for the user, which the orchestrator passes on as
    given."""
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
