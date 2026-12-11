"""Decides what each change makes of the work's steering: the orchestrator's aim taken in, each task
that the aim says is completed closed as completed, each task moved on by the result of its next
role, and the stage that the target reaches once no task is left."""

from __future__ import annotations

import copy
from typing import Any

from fault import Wrong

# A steering, and the orchestrator's aim, as `json.load` gives them, each in its schema's form.
Steering = dict[str, Any]
# Each stage of the target once no task is left, as the steering's schema names them.
STAGE = ("trying", "enough", "inspected")
# How many evaluated Rounds of content a task takes at most, as remaking that brings no remedy has a
# limit (the architecture's P3.3). What they leave is weighed by the orchestrator.
LIMIT = 2
_WAY = ("next", "evaluated", "entry")


def taken_in(
    steering: Steering | None, aim: dict[str, Any], closed: list[dict[str, Any]]
) -> tuple[Steering, list[dict[str, Any]]]:
    """The steering with the orchestrator's aim taken in, and the tasks it closes: those that the
    aim says are completed, then those that it leaves out, canceled. A new task's id is one past
    every id that the work has held, as an id is never given again. Raises Wrong where the aim asks
    what the work can't do, such as changing a stage, which only `marked` writes, saying what to
    give instead."""
    held_stages = _stages(steering["ost"]["opportunities"]) if steering else {}
    for words, stage in _stages(aim["ost"]["opportunities"]).items():
        if stage != held_stages.get(words):
            raise Wrong(
                f"the aim changes the stage of the solution {words!r}; a stage is written by"
                " `steering mark` alone, so give each solution's stage as the steering holds it"
            )
    held = {each["id"]: each for each in (steering["tasks"] if steering else [])}
    last = max((int(each["id"]) for each in [*held.values(), *closed]), default=0)
    tasks, completed = [], []
    for each in aim["tasks"]:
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
    told = {"ost": copy.deepcopy(aim["ost"]), "tasks": tasks, "decisions": list(aim["decisions"])}
    return told, [*completed, *canceled]


def aimed(opportunities: list[dict[str, Any]]) -> dict[str, Any] | None:
    """The target solution, else None."""
    for each in opportunities:
        for solution in each.get("solutions", []):
            if solution.get("target"):
                return solution
        found = aimed(each.get("children", []))
        if found is not None:
            return found
    return None


def _stages(opportunities: list[dict[str, Any]]) -> dict[str, str | None]:
    found: dict[str, str | None] = {}
    for each in opportunities:
        for solution in each.get("solutions", []):
            found[solution["solution"]] = solution.get("stage")
        found.update(_stages(each.get("children", [])))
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
    kept.update({key: told[key] for key in ("task", "kind", "refactor") if key in told})
    if had:
        kept.update({key: had[key] for key in _WAY if key in had})
    said = told.get("next")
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
    """The steering with each task moved on by its next role's result, `results` holding them by
    task and role, and the tasks that ended, completed."""
    marked = copy.deepcopy(steering)
    left, completed = [], []
    for each in marked["tasks"]:
        role = each.get("next", "generator")
        found = results.get(each["id"], {}).get(role) if "entry" in each else None
        if found is None or not _ended(each, role, found):
            left.append(each)
        else:
            completed.append({**each, "closed": "completed"})
    marked["tasks"] = left
    return marked, completed


def _ended(each: dict[str, Any], role: str, found: dict[str, Any]) -> bool:
    if found["result"] == "point":
        each["next"] = "orchestrator"
        return False
    if role == "generator":
        each["next"] = "evaluator"
        return False
    if role == "evaluator":
        each["evaluated"] = each.get("evaluated", 0) + 1
        if found["more"]:
            each["next"] = "orchestrator"
            return False
    if role == "refactorer" or "refactor" not in each:
        return True
    each["next"] = "refactorer"
    each.pop("entry", None)
    return False


def marked(steering: Steering, stage: str) -> Steering:
    """Raises Wrong where the stage is none of STAGE or the tree holds no target."""
    if stage not in STAGE:
        raise Wrong(f"{stage!r} isn't a stage of the work; give one of {', '.join(STAGE)}")
    held = copy.deepcopy(steering)
    found = aimed(held["ost"]["opportunities"])
    if found is None:
        raise Wrong("the tree holds no target to mark; give the work's target by `steering aim`")
    found["stage"] = stage
    return held
