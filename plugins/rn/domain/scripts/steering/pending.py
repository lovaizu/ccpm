from __future__ import annotations

import copy

from steering import designing, running
from steering.designing import Steering


def with_fact(steering: Steering, fact: str) -> Steering:
    marked = copy.deepcopy(steering)
    if fact not in marked.get("facts", []):
        marked["facts"] = [*marked.get("facts", []), fact]
    return marked


def held_back(steering: Steering) -> bool:
    return designing.is_due(steering) or plan_due(steering)


def plan_due(steering: Steering) -> bool:
    waits = "asked" in steering or "facts" in steering
    if "decomposer" in running.ids(steering) or not waits:
        return False
    return designing.stands(steering)


def unplanned(steering: Steering) -> bool:
    return "facts" in steering or "asked" in steering or designing.is_open(steering)


def undivided(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    if not marked["tasks"] and "asked" not in marked and not designing.is_open(marked):
        marked.pop("facts", None)
    return marked
