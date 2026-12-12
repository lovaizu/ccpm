"""Decides what waits now in the work, from its steering alone."""

from __future__ import annotations

from steering.record import Steering, aimed

_AFTER = {
    None: "hand-over",
    "trying": "trying",
    "enough": "refactor",
    "refactored": "inspect",
    "inspected": "ended",
}


def due(steering: Steering) -> list[str]:
    """What waits now, a line each, its words apart by a tab.

    Takes: the steering, in its schema's form.
    Gives: `weigh` where no solution of the tree is the target; else
    `make\\t<id>\\t<kind>\\t<next>` for the first task, `<next>` the role it takes next, as the
    steering's schema names it; else `hand-over\\t<solution>` before the hand-over,
    `trying\\t<solution>` while it's in the user's hands, `refactor` once they say it's enough,
    `inspect` once it's refactored, and `ended` once the inspection passed, `<solution>` the
    target's words.
    Changes: nothing.
    Refuses: nothing.
    """
    found = aimed(steering["ost"]["opportunities"])
    if found is None:
        return ["weigh"]
    if steering["tasks"]:
        each = steering["tasks"][0]
        return [f"make\t{each['id']}\t{each['kind']}\t{each.get('next', 'generator')}"]
    after = _AFTER[found.get("stage")]
    return [f"{after}\t{found['solution']}" if after in ("hand-over", "trying") else after]
