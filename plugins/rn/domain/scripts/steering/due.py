"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from steering.record import Steering, aimed

_AFTER = {None: "hand-over", "trying": "trying", "enough": "inspect", "inspected": "ended"}


def due(steering: Steering) -> list[str]:
    """What waits now, a line each, its words apart by a tab."""
    found = aimed(steering["ost"]["opportunities"])
    if found is None:
        return ["weigh"]
    if steering["tasks"]:
        each = steering["tasks"][0]
        return [f"make\t{each['id']}\t{each['kind']}\t{each.get('next', 'generator')}"]
    after = _AFTER[found.get("stage")]
    return [f"{after}\t{found['solution']}" if after in ("hand-over", "trying") else after]
