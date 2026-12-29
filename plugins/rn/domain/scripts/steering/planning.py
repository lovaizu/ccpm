from __future__ import annotations

import copy
from collections.abc import Mapping
from typing import Any

from fault import Wrong

from steering import designing, needs, running
from steering.designing import Steering
from steering.progress import task_completed, task_taken
from steering.rounds import Stand


def asked(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    for each in marked["tasks"]:
        each.pop("moved", None)
    facts = [*marked.get("asked", []), *marked.pop("facts", [])]
    if not facts:
        raise Wrong("no fact waits for a plan; give the decomposer the new fact in words on stdin")
    return designing.told(marked, facts)


def planned(
    steering: Steering,
    plan: dict[str, Any],
    closed: list[dict[str, Any]],
    stands: Mapping[str, Stand],
) -> tuple[Steering, list[dict[str, Any]]]:
    told = [_on_its_way(steering, each) for each in plan["tasks"]]
    tasks, ended = _tasks_taken(steering["tasks"], told, closed, stands)
    marked = {**copy.deepcopy(steering), "tasks": tasks, "end": plan["end"]}
    marked = designing.planned(steering, marked)
    marked.pop("asked", None)
    marked["planned"] = {
        "completed": _completed_among([*closed, *ended]),
        "decisions": len(steering["decisions"]),
    }
    return marked, ended


def completed_and_decided_since_the_plan(
    steering: Steering, closed: list[dict[str, Any]]
) -> tuple[int, int] | None:
    then = steering.get("planned")
    if then is None:
        return None
    ended = _completed_among(closed) - then["completed"]
    return ended, max(0, len(steering["decisions"]) - then["decisions"])


def _completed_among(tasks: list[dict[str, Any]]) -> int:
    return sum(each["closed"] == "completed" for each in tasks)


def _on_its_way(steering: Steering, told: dict[str, Any]) -> dict[str, Any]:
    if told.get("next") in (None, "completed"):
        return told
    went_on = {each["id"] for each in steering["tasks"] if "moved" in each}
    if told.get("id") not in {*went_on, *running.ids(steering)}:
        return told
    return {key: value for key, value in told.items() if key != "next"}


def _tasks_taken(
    held_tasks: list[dict[str, Any]],
    told_tasks: list[dict[str, Any]],
    closed: list[dict[str, Any]],
    stands: Mapping[str, Stand],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    held = {each["id"]: each for each in held_tasks}
    used = max((int(each["id"]) for each in [*held.values(), *closed]), default=0)
    last = _last_named(told_tasks, held, used)
    tasks, completed = [], []
    for each in told_tasks:
        if each.get("next") == "completed":
            completed.append(task_completed(each, held, stands))
            continue
        if "id" not in each:
            last += 1
        key = each.get("id", f"{last:03d}")
        tasks.append(task_taken({**each, "id": key}, held.get(key), stands.get(key)))
    kept = {each["id"] for each in [*tasks, *completed]}
    canceled = [{**each, "closed": "canceled"} for key, each in held.items() if key not in kept]
    done = [*completed, *(each for each in closed if each["closed"] == "completed")]
    needs.checked(tasks, {each["id"] for each in done})
    return tasks, [*completed, *canceled]


def _last_named(
    told_tasks: list[dict[str, Any]], held: dict[str, dict[str, Any]], used: int
) -> int:
    named: set[str] = set()
    for key in (each["id"] for each in told_tasks if "id" in each):
        if key not in held and int(key) <= used:
            raise Wrong(
                f"no task left has the id {key}; give a task that's left by its id, none that has"
                " closed, and a new one"
                f" with no id or one past {used:03d}: to mend what a closed task made, a new one"
                " whose next is fixer, and to make it again from its first Round, a new one with"
                " no next"
            )
        if key in named:
            raise Wrong(f"the plan gives the id {key} to two tasks; give each its own")
        named.add(key)
    return max([used, *map(int, named)])
