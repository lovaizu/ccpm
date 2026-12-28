"""What each change makes of the work's steering, within the limit on a task's evaluated Rounds."""

from __future__ import annotations

import copy
from collections.abc import Mapping
from typing import Any

from fault import Wrong

from steering import designing, needs, phases, roles, running, words
from steering.designing import Steering
from steering.rounds import Stand

# How many evaluated Rounds a task takes at most, so that remaking that brings no remedy
# comes to an end.
LIMIT = 2
_TOLD = ("name", "for", "task", "kind", "needs", "rests_on", "refactor", "phase", "coarse")
_WAY = ("next", "evaluated", "entry")
# What an aim leaves as it stands beside the tasks, as only facts, designs, and plans change it.
_PLANNING = (
    "end",
    "planned",
    "facts",
    "asked",
    "design",
    "redesign",
    "running",
    "cut",
    "asks",
    "awaited",
    "untold",
)


def taken_in(steering: Steering | None, aim: dict[str, Any]) -> Steering:
    held = steering or {}
    told: Steering = {}
    # An aim that gave a decision alone lost the work its tree with no word of it.
    tree = aim.get("ost", held.get("ost"))
    if tree is not None:
        told["ost"] = copy.deepcopy(tree)
    # Only the user's word changes the purpose, and an aim gives it only with that word.
    purpose = aim.get("purpose", held.get("purpose"))
    if purpose is not None:
        told["purpose"] = copy.deepcopy(purpose)
    told["tasks"] = copy.deepcopy(held.get("tasks", []))
    told["decisions"] = list(aim["decisions"])
    if "flow" in aim:
        words.checked(aim["flow"])
    told["flow"] = phases.heard(held.get("flow"), aim.get("flow"))
    told.update({key: copy.deepcopy(held[key]) for key in _PLANNING if key in held})
    if held.get("purpose") != told.get("purpose"):
        told["untold"] = True
        told = designing.with_fact(told, "an aim changed the purpose")
    changed = _changed(held, told)
    return with_fact(told, f"an aim changed {', '.join(changed)}") if changed else told


def of_the_user_gone(held: Steering | None, told: Steering) -> list[str]:
    """Those that name the user, as only their word changes what they decided."""
    before = (held or {}).get("decisions", [])
    return [each for each in before if each not in told["decisions"] and "user" in each]


def _changed(held: Steering, told: Steering) -> list[str]:
    """What a plan turns on, so that the decomposer is asked whether or not the orchestrator sees to
    it. It reads the rest in the steering."""
    parts = {
        "the tree": (held.get("ost"), told.get("ost")),
        "the flow's phases": (_taken_phases(held), _taken_phases(told)),
    }
    return [name for name, (before, after) in parts.items() if before != after]


def _taken_phases(steering: Steering) -> list[str]:
    """Those after the inception, as opening a purpose phase takes none yet."""
    phases = steering.get("flow", {}).get("phases", [])
    return [each["phase"] for each in phases[1:]]


def with_fact(steering: Steering, fact: str) -> Steering:
    marked = copy.deepcopy(steering)
    # One that a decomposer was started with is taken again, as its plan may have missed this one.
    if fact not in marked.get("facts", []):
        marked["facts"] = [*marked.get("facts", []), fact]
    return marked


def held_back(steering: Steering) -> bool:
    """Only until an architect or a decomposer is asked, so that neither can be skipped, while what
    the last plan freed and no fact breaks goes on as they design and plan. No decomposer can start
    before the first design."""
    return designing.is_due(steering) or plan_due(steering)


def plan_due(steering: Steering) -> bool:
    """A decomposer that a stop or a failure cut off has to be asked again with what it had."""
    waits = "asked" in steering or "facts" in steering
    if "decomposer" in running.ids(steering) or not waits:
        return False
    return designing.stands(steering)


def unplanned(steering: Steering) -> bool:
    return "facts" in steering or "asked" in steering or designing.is_open(steering)


def undivided(steering: Steering) -> Steering:
    """An inspection started with no task planned says that the orchestrator made the whole by
    itself, so no plan will ever take the facts that wait for one, and the work would stand still
    before its inspection."""
    marked = copy.deepcopy(steering)
    if not marked["tasks"] and "asked" not in marked and not designing.is_open(marked):
        marked.pop("facts", None)
    return marked


def asked(steering: Steering) -> Steering:
    """A decomposer that stopped left no plan, so the next gets the same facts, with those that came
    since."""
    marked = copy.deepcopy(steering)
    # A decomposer started now sees where each task stands.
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


def learned(steering: Steering, closed: list[dict[str, Any]]) -> tuple[int, int] | None:
    """How many tasks have completed and how many decisions were added since the plan was taken, or
    none where no plan stands."""
    then = steering.get("planned")
    if then is None:
        return None
    ended = _completed_among(closed) - then["completed"]
    return ended, max(0, len(steering["decisions"]) - then["decisions"])


def _completed_among(tasks: list[dict[str, Any]]) -> int:
    return sum(each["closed"] == "completed" for each in tasks)


def _on_its_way(steering: Steering, told: dict[str, Any]) -> dict[str, Any]:
    """A plan made before a task moved on names the role that it waited on then, which would throw
    away what a role makes now or has made since."""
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
    """An id is never given again."""
    held = {each["id"]: each for each in held_tasks}
    used = max((int(each["id"]) for each in [*held.values(), *closed]), default=0)
    last = _last_named(told_tasks, held, used)
    tasks, completed = [], []
    for each in told_tasks:
        if each.get("next") == "completed":
            completed.append(_completed(each, held, stands))
            continue
        if "id" not in each:
            last += 1
        key = each.get("id", f"{last:03d}")
        tasks.append(_task({**each, "id": key}, held.get(key), stands.get(key)))
    kept = {each["id"] for each in [*tasks, *completed]}
    canceled = [{**each, "closed": "canceled"} for key, each in held.items() if key not in kept]
    done = [*completed, *(each for each in closed if each["closed"] == "completed")]
    needs.checked(tasks, {each["id"] for each in done})
    return tasks, [*completed, *canceled]


def _last_named(
    told_tasks: list[dict[str, Any]], held: dict[str, dict[str, Any]], used: int
) -> int:
    """So that a task with no id takes none that the plan gives another."""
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


def _task(told: dict[str, Any], had: dict[str, Any] | None, stand: Stand | None) -> dict[str, Any]:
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
    if said in ("generator", "refactorer") and kept.get("evaluated", 0) >= LIMIT:
        raise Wrong(
            f"task {kept['id']} has had its {LIMIT} evaluated Rounds; say fixer to mend what they"
            " left, or leave it out and give a new task to make it again from its first Round"
        )
    return {**kept, "next": said}


def made(steering: Steering, task: str) -> tuple[Steering, list[dict[str, Any]]]:
    """A task closes with no plan, and the decomposer is asked only where that frees what it left
    coarse."""
    marked = copy.deepcopy(steering)
    each = next(each for each in marked["tasks"] if each["id"] == task)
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
    """What the orchestrator makes of a task's result, which needs no plan, as it leaves the
    division as it was."""
    held = {each["id"]: each for each in steering["tasks"]}
    if says == "completed":
        _completed({"id": task, "task": held[task]["task"]}, {task: held[task]}, {task: stand})
        return made(steering, task)
    marked = copy.deepcopy(steering)
    went_on = _task({**held[task], "next": says}, held[task], stand)
    marked["tasks"] = [
        _marked(marked, went_on) if each["id"] == task else each for each in marked["tasks"]
    ]
    return marked, []


def _marked(steering: Steering, task: dict[str, Any]) -> dict[str, Any]:
    """While a plan is out, as its decomposer knows nothing of the step."""
    return {**task, "moved": True} if "asked" in steering else task


def moved(
    steering: Steering, task: str, role: str, result: dict[str, Any], evaluated: int
) -> tuple[Steering, list[dict[str, Any]]]:
    """Goes by the role that ended, not by the one the task waits on, as a role may end again, such
    as once it has the answer to its point."""
    marked = copy.deepcopy(steering)
    each = next(each for each in marked["tasks"] if each["id"] == task)
    if role == "evaluator":
        each["evaluated"] = evaluated
    goes_to = roles.after(each, role, result)
    if goes_to is None:
        return made(marked, task)
    if goes_to == "refactorer":
        each.pop("entry")
    each["next"] = goes_to
    marked["tasks"] = [
        _marked(marked, held) if held["id"] == task else held for held in marked["tasks"]
    ]
    return marked, []
