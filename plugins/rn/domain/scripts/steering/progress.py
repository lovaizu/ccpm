from __future__ import annotations

import copy
from collections.abc import Mapping
from typing import Any

from fault import Wrong

from steering import needs, roles
from steering.designing import Steering
from steering.pending import with_fact
from steering.rounds import Stand

EVALUATED_ROUNDS_LIMIT = 2
MENDS_LIMIT = 2
_TOLD = ("name", "for", "task", "kind", "needs", "rests_on", "refactor", "phase", "coarse")
_WAY = ("next", "evaluated", "entry")


def task_of(steering: Steering, task: str) -> dict[str, Any]:
    for each in steering["tasks"]:
        if each["id"] == task:
            return each
    raise Wrong(f"no task has the id {task!r}; give it as `steering due` names it")


def task_completed(
    told: dict[str, Any], held: dict[str, dict[str, Any]], stands: Mapping[str, Stand]
) -> dict[str, Any]:
    if told.get("id") not in held:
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


def task_taken(
    told: dict[str, Any], had: dict[str, Any] | None, stand: Stand | None
) -> dict[str, Any]:
    kept = {"id": told["id"]}
    kept.update({key: told[key] for key in _TOLD if key in told})
    if kept["phase"] == "refactoring" and "refactor" not in kept:
        raise Wrong(
            f"task {kept['id']} of the refactoring names no refactor; give it the refactor best"
            " practice of its form: refactor-code for code, refactor-doc for a document"
        )
    if had:
        kept.update({key: had[key] for key in _WAY if key in had})
    said = told.get("next")
    if stand is not None and said is not None and said == stand.waits_on_role:
        return {**kept, "next": said}
    if said is not None or had is None:
        said = roles.first(told["phase"], said)
    if said is None:
        return kept
    for key in ("next", "entry"):
        kept.pop(key, None)
    if said in ("generator", "refactorer") and kept.get("evaluated", 0) >= EVALUATED_ROUNDS_LIMIT:
        raise Wrong(
            f"task {kept['id']} has had its {EVALUATED_ROUNDS_LIMIT} evaluated Rounds; say fixer"
            " to mend what they left, or leave it out and give a new task to make it again from its"
            " first Round"
        )
    if said == "fixer" and stand is not None and stand.mends_that_failed >= MENDS_LIMIT:
        raise Wrong(
            f"the last {MENDS_LIMIT} mends of task {kept['id']} didn't end their problem, so its"
            " cause lies elsewhere; give what the trials saw by `steering design`, or by `steering"
            " plan` where the design holds, in place of one more mend"
        )
    return {**kept, "next": said}


def made(steering: Steering, task: str) -> tuple[Steering, list[dict[str, Any]]]:
    marked = copy.deepcopy(steering)
    each = task_of(marked, task)
    marked["tasks"].remove(each)
    left = {each["id"] for each in marked["tasks"]}
    coarse = [each for each in marked["tasks"] if "coarse" in each]
    if any(needs.lacked(each, left) == [] for each in coarse):
        marked = with_fact(
            marked, f"task {task} is completed, and what waited on it can be divided"
        )
    return marked, [{**each, "closed": "completed"}]


def weighed(
    steering: Steering, task: str, says: str, stand: Stand
) -> tuple[Steering, list[dict[str, Any]]]:
    held = {each["id"]: each for each in steering["tasks"]}
    if says == "completed":
        task_completed({"id": task, "task": held[task]["task"]}, {task: held[task]}, {task: stand})
        return made(steering, task)
    marked = copy.deepcopy(steering)
    went_on = task_taken({**held[task], "next": says}, held[task], stand)
    marked["tasks"] = [
        _marked_while_a_plan_is_out(marked, went_on) if each["id"] == task else each
        for each in marked["tasks"]
    ]
    return marked, []


def _marked_while_a_plan_is_out(steering: Steering, task: dict[str, Any]) -> dict[str, Any]:
    return {**task, "moved": True} if "asked" in steering else task


def after_result(
    steering: Steering, task: str, record: str, result: dict[str, Any], evaluated: int
) -> tuple[Steering, list[dict[str, Any]]]:
    marked = copy.deepcopy(steering)
    each = task_of(marked, task)
    goes_to = roles.after(each, record, result)
    if roles.role_of(record) == "evaluator" and goes_to != "evaluator":
        each["evaluated"] = evaluated
    if goes_to is None:
        return made(marked, task)
    if goes_to == "refactorer":
        each.pop("entry")
    each["next"] = goes_to
    marked["tasks"] = [
        _marked_while_a_plan_is_out(marked, held) if held["id"] == task else held
        for held in marked["tasks"]
    ]
    return marked, []
