"""What starting a part of the work makes and gives, so that the orchestrator starts each role in
the same way and a new role adds nothing for it to know."""

from __future__ import annotations

import json
import os
from collections.abc import Callable
from typing import Any

import practice
import scratch
from fault import Wrong
from place import WorkPlace

from steering import designing, kinds, record, roles, rounds, running
from steering.designing import Steering
from steering.phases import takes
from steering.record import aimed, held_back

_SORT = {"generator": rounds.CONTENT, "refactorer": rounds.REFACTOR, "fixer": rounds.FIX}


# Each agent that rn starts, by the role that it takes, with the model that it runs on unless the
# user names another. A fork takes the conversation's own, and no plugin's agent can inherit it.
_AGENT = "rn:{}\tsonnet"
_FORK = "fork\t-"
_GIVEN = "given.md"


def started(
    work: WorkPlace, steering: Steering, part: str, words: Callable[[], str], plugin_root: str
) -> tuple[Steering, str]:
    """One line for the orchestrator, the agent, its model, and all that its start says, as each
    role knows by its own part what it does with what it gets, which waits for it in a file."""
    if part in running.ids(steering):
        raise Wrong(
            f"{part} runs already; where its role failed, `steering done` it first, and start it"
            " again"
        )
    if part == "architect":
        marked = designing.asked(steering)
        given = _of_the_whole(work, marked["redesign"]["asked"], ("Design", work.design))
        root = os.path.join(plugin_root, "domain")
        path = _left(os.path.dirname(work.design), given)
        says = (
            "You're now rn's architect, not its orchestrator. Read"
            f" {root}/architect.md whole, where rn's folder, `${{CLAUDE_PLUGIN_ROOT}}`, is"
            f" {plugin_root}, then carry it out by {path}."
        )
        return running.begun(marked, part), f"{_FORK}\t{says}\n"
    if part == "decomposer":
        marked = record.asked(steering)
        given = _of_the_whole(work, marked["asked"], ("Plan", work.plan))
        return running.begun(marked, part), _line(part, os.path.dirname(work.plan), given)
    if part in running.OF_RN:
        marked = record.undivided(steering)
        return running.begun(marked, part), _of_what_is_made(work, steering, part)
    return _task_started(work, steering, part, words, plugin_root)


def _of_what_is_made(work: WorkPlace, steering: Steering, role: str) -> str:
    """The inspector meets the change by the design, and the acceptance-tester the product by the
    purpose alone, as its users know nothing of how it was made."""
    given = [("Work", work.folder), ("Worktree", work.worktree)]
    if role == "inspector":
        given.append(("Steering", work.steering))
    else:
        purpose = steering.get("purpose", {})
        given += [("Purpose", purpose.get("what", "")), ("Intent", purpose.get("why", ""))]
        given.append(("Outcome", steering.get("ost", {}).get("outcome", "")))
        given.append(("Scratch", scratch.given(work, role)))
    said = "; ".join(f"{name}: {' '.join(value.split())}" for name, value in given if value)
    return f"{_AGENT.format(role)}\t{said}\n"


def _task_started(
    work: WorkPlace, steering: Steering, task: str, words: Callable[[], str], plugin_root: str
) -> tuple[Steering, str]:
    """An evaluator gets only what it judges by, with the outcome and the target once the work has
    a tree, as it meets only what the people would. A refactorer gets each best practice of its
    kind beside its refactoring's, as a refactoring keeps the form that each of its kind's
    templates gives."""
    each = startable(work, steering, task)
    root = rounds.folder_of(work, task)
    role = roles.next_role(each)
    if role == "orchestrator":
        raise Wrong(f"task {task} is yours to weigh, by the Rounds in {root}")
    given = [
        ("Worktree", work.worktree),
        ("Scratch", scratch.given(work, task)),
        ("Task", each["task"]),
    ]
    if role == "evaluator":
        if "entry" not in each:
            raise Wrong(f"task {task} has no Round to evaluate; start its generator first")
        folder = os.path.join(root, each["entry"])
        judges = _judges_by(work, plugin_root, steering, each, folder)
        given = [("Work", work.folder), *given, ("Round", folder), ("Judges by", judges)]
        return running.begun(steering, task, role=role), _line(role, folder, given)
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
    return marked, _line(role, folder, [*given, *what_for, *rests_on, *kept])


def startable(work: WorkPlace, steering: Steering, task: str) -> dict[str, Any]:
    each = _task(steering, task)
    if "coarse" in each:
        raise Wrong(
            f"task {task} isn't divided yet, as a result that could change it was still to come;"
            " start the decomposer, giving what's new by `steering plan` where no fact waits"
        )
    if task in designing.broken(steering):
        raise Wrong(
            f"task {task} waits for the design, then its plan, as it stands on what a new fact"
            " broke"
        )
    if held_back(steering) and not rounds.begun(work, task):
        raise Wrong(
            f"task {task} waits, as a fact waits for the architect or the decomposer; start that"
            " first, as `steering due` says"
        )
    if not takes(steering["flow"], each["phase"]):
        raise Wrong(
            f"task {task} waits for the plan, as the flow leaves out its phase, {each['phase']};"
            " give that by `steering plan`, for the decomposer to put it right"
        )
    return each


def _of_the_whole(
    work: WorkPlace, facts: list[str], writes: tuple[str, str]
) -> list[tuple[str, str]]:
    return [
        ("Worktree", work.worktree),
        ("Steering", work.steering),
        ("Closed", work.closed),
        *[("Fact", " ".join(each.split())) for each in facts],
        writes,
    ]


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


def _line(role: str, folder: str, given: list[tuple[str, str]]) -> str:
    return f"{_AGENT.format(role)}\tRead {_left(folder, given)}: it holds what you get.\n"


def _left(folder: str, given: list[tuple[str, str]]) -> str:
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, _GIVEN)
    with open(path, "w", encoding="utf-8") as f:
        f.writelines(f"{name}: {value}\n" for name, value in given)
    return path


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
    refactoring = roles.judges_a_refactoring(each)
    made_by = [each["refactor"]] if refactoring else kinds.given(steering["flow"], each)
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
