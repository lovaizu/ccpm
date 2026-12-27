"""What starting a task's next role makes and gives, which the orchestrator hands the role as it
stands."""

from __future__ import annotations

import json
import os
from collections.abc import Callable
from typing import Any

import practice
from fault import Wrong
from place import WorkPlace

from steering import designing, kinds, roles, rounds, running
from steering.designing import Steering
from steering.record import aimed, held_back
from steering.stages import takes

_SORT = {"generator": rounds.CONTENT, "refactorer": rounds.REFACTOR, "fixer": rounds.FIX}


def started(
    work: WorkPlace, steering: Steering, task: str, words: Callable[[], str], plugin_root: str
) -> tuple[Steering, str]:
    """An evaluator gets only what it judges by, with the outcome and the target once the work has
    a tree, as it meets only what the people would. A refactorer gets each best practice of its
    kind beside its refactoring's, as a refactoring keeps the form that each of its kind's
    templates gives."""
    each = _task(steering, task)
    if task in designing.broken(steering):
        raise Wrong(
            f"task {task} waits for the design, then its plan, as it stands on what a new fact"
            " broke"
        )
    if held_back(steering) and not rounds.begun(work, task):
        raise Wrong(
            f"task {task} waits, as a fact waits for the architect or the planner; ask first, as"
            " `steering due` says"
        )
    if not takes(steering["flow"], each["stage"]):
        raise Wrong(
            f"task {task} waits for the plan, as the flow leaves out its stage, {each['stage']};"
            " a planner, asked by `steering plan` where no plan is out, puts it right"
        )
    root = rounds.folder_of(work, task)
    role = roles.next_role(each)
    if role == "orchestrator":
        return steering, f"orchestrator\t{root}{os.sep}\n"
    if task in running.ids(steering):
        raise Wrong(
            f"task {task} runs already; where its role failed, `steering done` it first, and start"
            " it again"
        )
    given = [("Worktree", work.worktree), ("Task", each["task"])]
    if role == "evaluator":
        if "entry" not in each:
            raise Wrong(f"task {task} has no Round to evaluate; start its generator first")
        folder = os.path.join(root, each["entry"])
        judges = _judges_by(work, plugin_root, steering, each, folder)
        return running.begun(steering, task, role=role), _given(
            role, [("Work", work.folder), *given, ("Round", folder), ("Judges by", judges)]
        )
    practices = _practices(work, plugin_root, steering, each, role)
    # Read for a Fix alone, as the orchestrator gives words on stdin to no other start.
    problem = _problem(words()) if role == "fixer" else None
    folder = _entry(root, role, each, os.path.join(plugin_root, "domain", "schemas"))
    if problem is not None:
        with open(os.path.join(folder, "problem.md"), "w", encoding="utf-8") as f:
            f.write(problem)
    marked = running.begun(steering, task, role=role)
    _task(marked, task)["entry"] = os.path.basename(folder)
    place = "Fix" if role == "fixer" else "Round"
    # The evaluator isn't told, as it meets the deliverable without a word of what's meant.
    what_for = [("For", each["for"])] if "for" in each else []
    rests_on = [("Rests on", line) for line in each.get("rests_on", [])]
    kept = [("Steering", work.steering), ("Kind", each["kind"]), (place, folder), *practices]
    return marked, _given(role, [*given, *what_for, *rests_on, *kept])


def architect(work: WorkPlace, facts: list[str]) -> str:
    return _of_the_whole("architect", work, facts, ("Design", work.design))


def planner(work: WorkPlace, facts: list[str]) -> str:
    return _of_the_whole("planner", work, facts, ("Plan", work.plan))


def _of_the_whole(role: str, work: WorkPlace, facts: list[str], writes: tuple[str, str]) -> str:
    return _given(
        role,
        [
            ("Worktree", work.worktree),
            ("Steering", work.steering),
            ("Closed", work.closed),
            *[("Fact", " ".join(each.split())) for each in facts],
            writes,
        ],
    )


def _practices(
    work: WorkPlace, plugin_root: str, steering: Steering, each: dict[str, Any], role: str
) -> list[tuple[str, str]]:
    paths = [_practice(work, plugin_root, kind) for kind in kinds.given(steering["flow"], each)]
    if role != "refactorer":
        return [("Best practice", path) for path in paths]
    return [
        ("Refactor best practice", _practice(work, plugin_root, each["refactor"])),
        *[("Kind's best practice", path) for path in paths],
    ]


def _problem(words: str) -> str:
    if not words.strip():
        raise Wrong(
            "the problem's words are empty; give them on stdin, the user's in clear words or a"
            " finding as it stands"
        )
    return words if words.endswith("\n") else words + "\n"


def _given(role: str, things: list[tuple[str, str]]) -> str:
    return role + "\n" + "".join(f"{name}: {value}\n" for name, value in things)


def _task(steering: Steering, task: str) -> dict[str, Any]:
    for each in steering["tasks"]:
        if each["id"] == task:
            return each
    raise Wrong(f"no task has the id {task!r}; give it as `steering due` names it")


def _entry(root: str, role: str, each: dict[str, Any], schemas: str) -> str:
    sort = _SORT[role]
    entry = each.get("entry", "")
    # An entry of the role's own sort still waits on the role, as a stop or the role's point left
    # it, since rn's hook moves the task on once the role has made it.
    if entry.endswith(f"-{sort}"):
        return os.path.join(root, entry)
    made = rounds.entries(root, schemas)
    folder = os.path.join(root, rounds.named(made[-1].number + 1 if made else 1, sort))
    os.makedirs(folder, exist_ok=True)
    return folder


def _practice(work: WorkPlace, plugin_root: str, kind: str) -> str:
    found = practice.kinds(plugin_root, work.worktree)
    if kind not in found:
        raise Wrong(
            f"rn has no best practice of the kind {kind!r}; give the deliverable a kind it has,"
            " or make its best practice at .rn/best-practices/<kind>/ first"
        )
    return found[kind]


def _judges_by(
    work: WorkPlace, plugin_root: str, steering: Steering, each: dict[str, Any], folder: str
) -> str:
    made_by = kinds.given(steering["flow"], each)
    read = {kind: practice.read(_practice(work, plugin_root, kind)) for kind in made_by}
    held: dict[str, Any] = {"goals": practice.judged_by(read)}
    if "ost" in steering:
        solution = aimed(steering["ost"]["opportunities"]) or {"solution": "", "assumptions": []}
        held.update(
            outcome=steering["ost"]["outcome"],
            solution=solution["solution"],
            assumptions=solution["assumptions"],
        )
    path = os.path.join(folder, "judges-by.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(held, f, indent=1, ensure_ascii=False)
        f.write("\n")
    return path
