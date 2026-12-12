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
STAGE = ("trying", "enough", "refactored", "inspected")
# How many evaluated Rounds of content a task takes at most, as remaking that brings no remedy has a
# limit (the architecture's P3.3). What they leave is weighed by the orchestrator.
LIMIT = 2
_WAY = ("next", "evaluated", "entry")


def taken_in(
    steering: Steering | None, aim: dict[str, Any], closed: list[dict[str, Any]]
) -> tuple[Steering, list[dict[str, Any]]]:
    """The steering with the orchestrator's aim taken in, and each task that it closes.

    Takes: the steering as it stands, or None where the work has none yet, the aim in its
    schema's form, and the work's closed tasks.
    Gives: a new steering: the aim's tree, tasks, and decisions; each task of the aim with an id
    keeping where the steering holds it on its way; each new one with the next id, one past the
    highest that the steering and the closed tasks hold, as an id is never given again, a new
    task with a `refactor` taking its refactorer next, as a refactoring has no Round of content;
    and each task whose next the aim says taking it with no entry, as its next role starts its
    own. Then each task that the aim says is completed, by next completed, in the aim's order,
    then each that the steering holds and the aim leaves out, each as the steering held it, with
    `closed` completed or canceled, as no role starts for either.
    Changes: nothing.
    Refuses: Wrong where the aim gives a solution a stage other than the one that the steering
    holds on the solution of its words, none where it holds none, as only `marked` writes a stage,
    naming the solution; where an aim's id names no task that the steering holds, naming the id
    and the new task to give instead, whose next is fixer to mend what a closed task made, or
    with no next to make it again from its first Round; where a new task's next is completed, as
    it has made nothing; where a task gives a `refactor` while the aim's target isn't enough,
    naming the task, as a later task or mend would throw a refactoring made before away, and the
    inspection reviews what the refactoring made; where a task's `refactor` isn't the one its kind
    takes, refactor-code for code and refactor-doc for each other kind, naming the task; where it
    gives a refactoring task again with no `refactor`, naming the task; where the aim says
    refactorer of a task with no `refactor`, as a task's Rounds and Fixes end with no
    refactoring, or generator or fixer of one with it, naming the task; or where it would make a
    task again past LIMIT evaluated Rounds, naming the task and what it takes instead.
    """
    held_stages = _stages(steering["ost"]["opportunities"]) if steering else {}
    for words, stage in _stages(aim["ost"]["opportunities"]).items():
        if stage != held_stages.get(words):
            raise Wrong(
                f"the aim changes the stage of the solution {words!r}; a stage is written by"
                " `steering mark` alone, so give each solution's stage as the steering holds it"
            )
    _refactorings_fit(aim)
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
    """The solution that the work aims at, with its assumptions, found anywhere in the tree, else
    None."""
    for each in opportunities:
        for solution in each.get("solutions", []):
            if solution.get("target"):
                return solution
        found = aimed(each.get("children", []))
        if found is not None:
            return found
    return None


def _refactorings_fit(aim: dict[str, Any]) -> None:
    stage = (aimed(aim["ost"]["opportunities"]) or {}).get("stage")
    for each in aim["tasks"]:
        if "refactor" not in each:
            continue
        if stage != "enough":
            raise Wrong(
                f"the task {each['task']!r} refactors by {each['refactor']}, which is taken in"
                " only while the target is enough, once the user says so and before it's"
                " refactored; give the task with no refactor, or give it then"
            )
        fit = "refactor-code" if each["kind"] == "code" else "refactor-doc"
        if each["refactor"] != fit:
            raise Wrong(
                f"the task {each['task']!r} is of the kind {each['kind']}, which {fit} refactors,"
                f" not {each['refactor']}; give refactor-code for code, and refactor-doc for each"
                " other kind"
            )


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
        if "refactor" in had and "refactor" not in told:
            raise Wrong(
                f"task {kept['id']} refactors by {had['refactor']}; give it again with that"
                " refactor, or leave it out to cancel it"
            )
        kept.update({key: had[key] for key in _WAY if key in had})
    said = told.get("next", "refactorer" if had is None and "refactor" in kept else None)
    if said is None:
        return kept
    for key in ("next", "entry"):
        kept.pop(key, None)
    if said == "refactorer" and "refactor" not in kept:
        raise Wrong(
            f"task {kept['id']} has no refactor, and a task's Rounds and Fixes end with no"
            " refactoring; say generator, fixer, or completed of it, and refactor its kind across"
            " the pull request by a refactoring task once the target is enough"
        )
    if said != "refactorer" and "refactor" in kept:
        raise Wrong(
            f"task {kept['id']} refactors by {kept['refactor']}, which its refactorer alone takes;"
            " say refactorer or completed of it"
        )
    if said == "generator" and kept.get("evaluated", 0) >= LIMIT:
        raise Wrong(
            f"task {kept['id']} has had its {LIMIT} evaluated Rounds; say fixer to mend what they"
            " left, or leave it out and give a new task to make it again from its first Round"
        )
    return {**kept, "next": said}


def moved(
    steering: Steering, results: dict[str, dict[str, dict[str, Any]]]
) -> tuple[Steering, list[dict[str, Any]]]:
    """The steering with each task moved on by the result of its next role, and each task that
    it completes.

    Takes: the steering, and for each task's id, the results that its entry holds, by role.
    Gives: a new steering in which each task whose next role's result is there takes what follows
    it: a generator's made, its evaluator; a point, a generator's, a fixer's, or a refactorer's,
    the orchestrator's weighing; an evaluator's result, one more evaluated Round, then its weighing
    of what it found, else its end; a fixer's or a refactorer's made, its end, as a task's Rounds
    and Fixes end with no refactoring. A task that ends goes, and comes after the steering as it
    last stood, with `closed` completed. Each other task stays as it is.
    Changes: nothing.
    Refuses: nothing.
    """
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
    return True


def marked(steering: Steering, stage: str) -> Steering:
    """The steering with the stage that its target reached.

    Takes: the steering, and the stage, one of STAGE.
    Gives: a new steering whose target is at that stage.
    Changes: nothing.
    Refuses: Wrong where the stage is none of STAGE, or where the tree holds no target.
    """
    if stage not in STAGE:
        raise Wrong(f"{stage!r} isn't a stage of the work; give one of {', '.join(STAGE)}")
    held = copy.deepcopy(steering)
    found = aimed(held["ost"]["opportunities"])
    if found is None:
        raise Wrong("the tree holds no target to mark; give the work's target by `steering aim`")
    found["stage"] = stage
    return held
