"""What starting a task's next role makes and gives, which the orchestrator hands the role as it
stands."""

from __future__ import annotations

import json
import os
from typing import Any

import practice
from fault import Wrong
from place import WorkPlace

from steering import kinds, rounds, stages
from steering.record import Steering, aimed

_STAGE = {"generator": rounds.CONTENT, "refactorer": rounds.REFACTOR, "fixer": rounds.FIX}


def started(
    work: WorkPlace, steering: Steering, task: str, words: str, plugin_root: str
) -> tuple[Steering, str]:
    """An evaluator gets only what it judges by, with the outcome and the target, as it meets only
    what the people would. A refactorer gets each best practice of its kind beside its
    refactoring's, as a refactoring keeps the form that each of its kind's templates gives."""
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
    paths = [_practice(work, plugin_root, kind) for kind in _made_by(steering, each)]
    practices = [("Best practice", path) for path in paths]
    if role == "refactorer":
        practices = [
            ("Refactor best practice", _practice(work, plugin_root, each["refactor"])),
            *[("Kind's best practice", path) for path in paths],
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


def _made_by(steering: Steering, each: dict[str, Any]) -> list[str]:
    if "flows" not in steering:
        return [each["kind"]]
    return kinds.given(stages.current_flow(steering), each)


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
    if "flows" in steering:
        made_by = _made_by(steering, each)
        read = {kind: practice.read(_practice(work, plugin_root, kind)) for kind in made_by}
        held: dict[str, Any] = {"goals": practice.judged_by(read)}
    else:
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
