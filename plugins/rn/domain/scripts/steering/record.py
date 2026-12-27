from __future__ import annotations

import copy
from collections.abc import Mapping
from typing import Any

from fault import Wrong

from steering import roles, stages
from steering.rounds import Stand

Steering = dict[str, Any]
MOST_EVALUATED_ROUNDS = 2
_FIELDS_AN_AIM_GIVES = ("task", "kind", "rests_on", "refactor", "stage")
_FIELDS_ONLY_STEERING_SETS = ("next", "evaluated", "entry")


def taken_in(
    steering: Steering | None,
    aim: dict[str, Any],
    closed: list[dict[str, Any]],
    stands: Mapping[str, Stand],
) -> tuple[Steering, list[dict[str, Any]]]:
    held = steering or {}
    tasks, ended = _tasks_taken(held.get("tasks", []), aim["tasks"], closed, stands)
    told: Steering = {}
    if "ost" in aim:
        told["ost"] = copy.deepcopy(aim["ost"])
    purpose = aim.get("purpose", held.get("purpose"))
    if purpose is not None:
        told["purpose"] = copy.deepcopy(purpose)
    told["tasks"] = tasks
    told["decisions"] = list(aim["decisions"])
    told["flow"] = stages.heard(held.get("flow"), aim.get("flow"))
    return told, ended


def _tasks_taken(
    held_tasks: list[dict[str, Any]],
    told_tasks: list[dict[str, Any]],
    closed: list[dict[str, Any]],
    stands: Mapping[str, Stand],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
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
            completed.append(_completed(each, held, stands))
            continue
        if "id" not in each:
            last += 1
        key = each.get("id", f"{last:03d}")
        tasks.append(_task({**each, "id": key}, held.get(key), stands.get(key)))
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


def _completed(
    told: dict[str, Any], held: dict[str, dict[str, Any]], stands: Mapping[str, Stand]
) -> dict[str, Any]:
    if "id" not in told:
        raise Wrong(
            "a new task has made nothing to complete; say completed only of a task that's left,"
            " by its id"
        )
    if not stands[told["id"]].has_result:
        raise Wrong(
            f"task {told['id']} has made nothing to complete, as no Round or Fix of it holds a"
            " role's result; leave it out to cancel it, or keep it with no next to have it made:"
            f" {told['task']}"
        )
    return {**held[told["id"]], "closed": "completed"}


def _task(told: dict[str, Any], had: dict[str, Any] | None, stand: Stand | None) -> dict[str, Any]:
    kept = {"id": told["id"]}
    kept.update({key: told[key] for key in _FIELDS_AN_AIM_GIVES if key in told})
    if kept["stage"] == "refactoring" and "refactor" not in kept:
        raise Wrong(
            f"task {kept['id']} of the refactoring names no refactor; give it the refactor best"
            " practice of its form: refactor-code for code, refactor-doc for a document"
        )
    if had:
        kept.update({key: had[key] for key in _FIELDS_ONLY_STEERING_SETS if key in had})
    said = told.get("next")
    if stand is not None and said is not None and said == stand.waits_on_role:
        return {**kept, "next": said}
    if said is not None or had is None:
        said = roles.first(told["stage"], said)
    if said is None:
        return kept
    for key in ("next", "entry"):
        kept.pop(key, None)
    if said == "generator" and kept.get("evaluated", 0) >= MOST_EVALUATED_ROUNDS:
        raise Wrong(
            f"task {kept['id']} has had its {MOST_EVALUATED_ROUNDS} evaluated Rounds; say fixer"
            " to mend what they left, or leave it out and give a new task to make it again from"
            " its first Round"
        )
    return {**kept, "next": said}


def moved(
    steering: Steering, task: str, ended_role: str, result: dict[str, Any], evaluated: int
) -> tuple[Steering, list[dict[str, Any]]]:
    marked = copy.deepcopy(steering)
    each = next(each for each in marked["tasks"] if each["id"] == task)
    if ended_role == "evaluator":
        each["evaluated"] = evaluated
    goes_to = roles.after(each, ended_role, result)
    if goes_to is None:
        marked["tasks"].remove(each)
        return marked, [{**each, "closed": "completed"}]
    if goes_to == "refactorer":
        each.pop("entry")
    each["next"] = goes_to
    return marked, []
