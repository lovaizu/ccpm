"""Decides what starting a task's next role makes and gives: a Round or Fix to work in, as
the steering's entry names it, new for a role that starts its own, and the same where a stop left
it with no result; and all that the role is given there, which the orchestrator hands it as it
stands."""

from __future__ import annotations

import json
import os
from typing import Any

import practice
from fault import Wrong
from place import WorkPlace

from steering import rounds
from steering.record import Steering, aimed

_STAGE = {"generator": rounds.CONTENT, "refactorer": rounds.REFACTOR, "fixer": rounds.FIX}
# The best practices that a refactoring of the kind meets beside its refactor best practice, where
# they're more than the kind's own, as the refactorer's strategy in dev/rn/architecture.md lists
# them: code's design and tests are made by best practices of their own.
_REFACTORED_BY = {"code": ("software-design", "test-design", "code", "test-implementation")}


def started(
    work: WorkPlace, steering: Steering, task: str, words: str, plugin_root: str
) -> tuple[Steering, str]:
    """The steering with the task's next role started, and what gives the role.

    Takes: the work, its steering, the task's id as the steering names it, the problem's words
    for a Fix, and rn's folder.
    Gives: the steering as it is, and for the orchestrator's weighing, `orchestrator\\t<folder>`,
    the folder of the task's Rounds and Fixes, as the orchestrator weighs each fact of them and what
    was made itself; else the role's name on a line, then a line `<name>: <value>` for each thing
    the role is given: the worktree and the task's words; for its evaluator, the work's folder, its
    Round, and `judges-by.json` written there with what `practice.judged` gives and the outcome, the
    target solution, and its assumptions, word for word, as it meets only what the people would; for
    each other role, the steering with its entry, the steering's path, the task's kind, the folder
    made one past the task's last entry, or its entry where a stop left the role there with no
    result, a Fix's with `problem.md` holding the words, and the best practice of its kind, or for
    its refactorer, a `Best practice` line for each that its kind is refactored by, for code
    software-design, test-design, code, and test-implementation, else the kind's own, then the
    task's `Refactor best practice`.
    Changes: makes the folder, and writes judges-by.json or problem.md in it.
    Refuses: Wrong where no task has the id, where its evaluator has no Round to
    judge, where a Fix's words are empty, or where rn has no best practice of the kind.
    """
    each = _task(steering, task)
    root = rounds.folder_of(work, task)
    role = each.get("next", "generator")
    if role == "orchestrator":
        return steering, f"orchestrator\t{root}{os.sep}\n"
    given = [("Worktree", work.worktree), ("Task", each["task"])]
    if role == "evaluator":
        if "entry" not in each:
            raise Wrong(f"task {task} has no Round to evaluate; start its generator first")
        folder = os.path.join(root, each["entry"])
        judges = _judges_by(work, plugin_root, steering, each, folder)
        return steering, _given(
            role, [("Work", work.folder), *given, ("Round", folder), ("Judges by", judges)]
        )
    practices = [("Best practice", _practice(work, plugin_root, each["kind"]))]
    if role == "refactorer":
        practices = _refactored_by(work, plugin_root, each)
    if role == "fixer" and not words.strip():
        raise Wrong("the problem's words are empty; give them on stdin as they were said")
    folder = _entry(root, role, each, os.path.join(plugin_root, "domain", "schemas"))
    if role == "fixer":
        with open(os.path.join(folder, "problem.md"), "w", encoding="utf-8") as f:
            f.write(words if words.endswith("\n") else words + "\n")
    marked = json.loads(json.dumps(steering))
    _task(marked, task)["entry"] = os.path.basename(folder)
    place = "Fix" if role == "fixer" else "Round"
    kept = [("Steering", work.steering), ("Kind", each["kind"]), (place, folder), *practices]
    return marked, _given(role, [*given, *kept])


def _given(role: str, things: list[tuple[str, str]]) -> str:
    return role + "\n" + "".join(f"{name}: {value}\n" for name, value in things)


def _task(steering: Steering, task: str) -> dict[str, Any]:
    for each in steering["tasks"]:
        if each["id"] == task:
            return each
    raise Wrong(f"no task has the id {task!r}; give it as `steering due` names it")


def _entry(root: str, role: str, each: dict[str, Any], schemas: str) -> str:
    stage = _STAGE[role]
    entry = each.get("entry", "")
    # An entry of the role's own stage is one that a stop left with no result, as rn's hook moves
    # the task on once a result is there.
    if entry.endswith(f"-{stage}"):
        return os.path.join(root, entry)
    made = rounds.entries(root, schemas)
    folder = os.path.join(root, rounds.named(made[-1].number + 1 if made else 1, stage))
    os.makedirs(folder, exist_ok=True)
    return folder


def _refactored_by(
    work: WorkPlace, plugin_root: str, each: dict[str, Any]
) -> list[tuple[str, str]]:
    kinds = _REFACTORED_BY.get(each["kind"], (each["kind"],))
    return [
        *(("Best practice", _practice(work, plugin_root, kind)) for kind in kinds),
        ("Refactor best practice", _practice(work, plugin_root, each["refactor"])),
    ]


def _practice(work: WorkPlace, plugin_root: str, kind: str | None) -> str:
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
    held = practice.judged(practice.read(_practice(work, plugin_root, each["kind"])))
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
