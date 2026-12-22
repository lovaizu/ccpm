"""What each change makes of the work's steering, down to how many evaluated Rounds a task has had
against their limit."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

from steering import roles, stages

# A steering as `json.load` gives it, in its schema's form.
Steering = dict[str, Any]
# How many evaluated Rounds of content a task takes at most, as remaking that brings no remedy has a
# limit (the architecture's P4.3).
LIMIT = 2
_TOLD = ("task", "kind", "rests_on", "refactor", "stage")
_WAY = ("next", "evaluated", "entry")


def taken_in(
    steering: Steering | None, aim: dict[str, Any], closed: list[dict[str, Any]]
) -> tuple[Steering, list[dict[str, Any]]]:
    held = steering or {}
    tasks, ended = _tasks_taken(held.get("tasks", []), aim["tasks"], closed)
    told: Steering = {}
    if "ost" in aim:
        told["ost"] = copy.deepcopy(aim["ost"])
    # Only the user's word changes the purpose, and an aim gives it only with that word.
    purpose = aim.get("purpose", held.get("purpose"))
    if purpose is not None:
        told["purpose"] = copy.deepcopy(purpose)
    told["tasks"] = tasks
    told["decisions"] = list(aim["decisions"])
    told["flow"] = stages.heard(held.get("flow"), aim.get("flow"))
    return told, ended


def _tasks_taken(
    held_tasks: list[dict[str, Any]], told_tasks: list[dict[str, Any]], closed: list[dict[str, Any]]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """An id is never given again."""
    held = {each["id"]: each for each in held_tasks}
    last = max((int(each["id"]) for each in [*held.values(), *closed]), default=0)
    tasks, completed = [], []
    for each in told_tasks:
        if "id" in each and each["id"] not in held:
            raise Wrong(
                f"no task left has the id {each['id']}; give a task that's left by its id, and a"
                " new one with no id: to mend what a closed task made, a new one whose next is"
                " fixer, and to make it again from its first Round, a new one with no next"
            )
        if each.get("next") == "completed":
            completed.append(_completed(each, held))
            continue
        if "id" not in each:
            last += 1
        tasks.append(_task(each, held.get(each.get("id", "")), f"{last:03d}"))
    kept = {each["id"] for each in [*tasks, *completed]}
    canceled = [{**each, "closed": "canceled"} for key, each in held.items() if key not in kept]
    return tasks, [*completed, *canceled]


def aimed(opportunities: list[dict[str, Any]]) -> dict[str, Any] | None:
    return next((each for each in solutions(opportunities) if each.get("target")), None)


def solutions(opportunities: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for each in opportunities or []:
        found += each.get("solutions", []) + solutions(each.get("children"))
    return found


def _completed(told: dict[str, Any], held: dict[str, dict[str, Any]]) -> dict[str, Any]:
    if "id" not in told:
        raise Wrong(
            "a new task has made nothing to complete; say completed only of a task that's left,"
            " by its id"
        )
    return {**held[told["id"]], "closed": "completed"}


def _task(told: dict[str, Any], had: dict[str, Any] | None, new: str) -> dict[str, Any]:
    kept = {"id": told.get("id", new)}
    kept.update({key: told[key] for key in _TOLD if key in told})
    if kept["stage"] == "refactoring" and "refactor" not in kept:
        raise Wrong(
            f"task {kept['id']} of the refactoring names no refactor; give it the refactor best"
            " practice of its form: refactor-code for code, refactor-doc for a document"
        )
    if had:
        kept.update({key: had[key] for key in _WAY if key in had})
    said = told.get("next")
    if said is not None or had is None:
        said = roles.first(told["stage"], said)
    if said is None:
        return kept
    for key in ("next", "entry"):
        kept.pop(key, None)
    if said == "generator" and kept.get("evaluated", 0) >= LIMIT:
        raise Wrong(
            f"task {kept['id']} has had its {LIMIT} evaluated Rounds; say fixer to mend what they"
            " left, or leave it out and give a new task to make it again from its first Round"
        )
    return {**kept, "next": said}


def moved(
    steering: Steering, results: dict[str, dict[str, dict[str, Any]]]
) -> tuple[Steering, list[dict[str, Any]]]:
    marked = copy.deepcopy(steering)
    left, completed = [], []
    for each in marked["tasks"]:
        role = roles.next_role(each)
        found = results.get(each["id"], {}).get(role) if "entry" in each else None
        if found is None or not _ended(each, role, found):
            left.append(each)
        else:
            completed.append({**each, "closed": "completed"})
    marked["tasks"] = left
    return marked, completed


def _ended(each: dict[str, Any], role: str, found: dict[str, Any]) -> bool:
    if role == "evaluator":
        each["evaluated"] = each.get("evaluated", 0) + 1
    goes_to = roles.after(each, role, found)
    if goes_to is None:
        return True
    if goes_to == "refactorer":
        each.pop("entry")
    each["next"] = goes_to
    return False
