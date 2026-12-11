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


def started(
    work: WorkPlace, steering: Steering, task: str, words: str, plugin_root: str
) -> tuple[Steering, str]:
    """The steering with the task's next role started, and the lines that give the role, which the
    orchestrator hands on as they stand. Makes the Round or Fix to work in. An evaluator gets in
    `judges-by.json` only what it judges by with the outcome and the target, as it meets only what
    the people would; a refactorer gets its kind's best practice beside its refactoring's, as a
    refactoring keeps the form that its kind's template gives. Raises Wrong where the task can't
    start, saying what to give."""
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
        practices = [
            ("Refactor best practice", _practice(work, plugin_root, each["refactor"])),
            ("Kind's best practice", practices[0][1]),
        ]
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
