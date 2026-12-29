from __future__ import annotations

import json
import os
from collections.abc import Callable
from typing import Any

import practice
import scratch
from agent import RN_AGENT_TYPE_PREFIX
from fault import Wrong
from host import Host
from place import PROBLEM, WorkPlace, schema_folder
from repository import worktree

from steering import (
    closed,
    designing,
    findings,
    flow,
    kinds,
    pending,
    planning,
    progress,
    roles,
    rounds,
    running,
    unseen,
)
from steering.designing import Steering
from steering.ost import aimed
from steering.phases import takes

_SORT = {
    "generator": rounds.CONTENT,
    "evaluator": rounds.CONTENT,
    "refactorer": rounds.REFACTOR,
    "fixer": rounds.FIX,
}


_AGENT = RN_AGENT_TYPE_PREFIX + "{}\tsonnet"
_FORK = "fork\t-"
_GIVEN = "given.md"
_PRINCIPLES = "Read {} whole, as you judge each thing by it"
_STOOD = "stood"


def started(
    work: WorkPlace, steering: Steering, part: str, stdin: Callable[[], str], plugin_root: str
) -> tuple[Steering, str]:
    _refused_while_running(steering, part)
    if part == "architect":
        marked = designing.asked(steering)
        given = _of_the_whole(work, marked["redesign"]["asked"], ("Design", work.design))
        root = os.path.join(plugin_root, "domain")
        path = _left(os.path.dirname(work.design), given)
        says = (
            f"You're now rn's architect, not its orchestrator. {_by_principles(plugin_root)}. Then"
            f" read {root}/architect.md whole, where rn's folder, `${{CLAUDE_PLUGIN_ROOT}}`, is"
            f" {plugin_root}, and carry it out by {path}."
        )
        return running.begun(marked, part), f"{_FORK}\t{says}\n"
    if part == "decomposer":
        marked = planning.asked(steering)
        given = _of_the_whole(work, marked["asked"], ("Plan", work.plan))
        folder = os.path.dirname(work.plan)
        return running.begun(marked, part), _line(part, folder, given, plugin_root)
    return _task_started(work, steering, part, stdin, plugin_root)


def _refused_while_running(steering: Steering, part: str) -> None:
    if part in running.ids(steering):
        raise Wrong(
            f"{part} runs already; where its role failed, `steering done` it first, and start it"
            " again"
        )


def inspection_started(
    work: WorkPlace, steering: Steering, role: str, plugin_root: str, host: Host
) -> tuple[Steering, str]:
    _refused_while_running(steering, role)
    if role == "inspector":
        given = _of_the_change(work, steering, plugin_root, host)
    else:
        given = _of_what_is_made(work, steering)
    findings.cleared(work, role)
    said = _said(role, [*given, ("Findings", work.findings(role))], plugin_root)
    commit = unseen.head(work, host)
    marked = flow.inspected_again(pending.undivided(steering))
    held = len(steering.get("mended", []))
    tries = {"tries": held} if held and role == "acceptance-tester" else {}
    return running.begun(marked, role, commit=commit, **tries), said


def _of_the_change(
    work: WorkPlace, steering: Steering, plugin_root: str, host: Host
) -> list[tuple[str, str]]:
    return [
        ("Work", work.folder),
        ("Worktree", work.worktree),
        *_aim(steering),
        ("Steering", work.steering),
        *[("Best practice", each) for each in _of_all_made(work, steering, plugin_root)],
        ("Inspected before", unseen.inspected(work, steering, host) or ""),
    ]


def _of_all_made(work: WorkPlace, steering: Steering, plugin_root: str) -> list[str]:
    ended = closed.held(work, schema_folder(plugin_root))
    tasks = [each for each in ended if each["closed"] == "completed"]
    planned = [each for task in tasks for each in kinds.given(steering["flow"], task)]
    found = practice.kinds(plugin_root, work.worktree)
    held = dict.fromkeys([*planned, *steering.get("made", [])])
    return [found[each] for each in held if each in found]


def _of_what_is_made(work: WorkPlace, steering: Steering) -> list[tuple[str, str]]:
    return [
        ("Work", work.folder),
        ("Worktree", work.worktree),
        *_aim(steering),
        ("Outcome", steering.get("ost", {}).get("outcome", "")),
        ("Scratch", scratch.given(work, "acceptance-tester")),
        ("Mended since", " / ".join(steering.get("mended", []))),
    ]


def _aim(steering: Steering) -> list[tuple[str, str]]:
    purpose = steering.get("purpose", {})
    said = [("Purpose", purpose.get("what", "")), ("Intent", purpose.get("why", ""))]
    return [each for each in said if each[1]]


def _by_principles(plugin_root: str) -> str:
    path = os.path.join(plugin_root, "domain", "references", "principles.md")
    return _PRINCIPLES.format(path)


def _said(role: str, given: list[tuple[str, str]], plugin_root: str) -> str:
    said = "; ".join(f"{name}: {' '.join(value.split())}" for name, value in given if value)
    return f"{_AGENT.format(role)}\t{_by_principles(plugin_root)}. {said}\n"


def _task_started(
    work: WorkPlace, steering: Steering, task: str, stdin: Callable[[], str], plugin_root: str
) -> tuple[Steering, str]:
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
        return _evaluation_started(work, steering, each, given, plugin_root)
    practices = _practices(work, plugin_root, steering, each, role)
    problem = _problem(stdin()) if role == "fixer" else None
    folder = _entry(root, role, each, schema_folder(plugin_root))
    if problem is not None:
        with open(os.path.join(folder, PROBLEM), "w", encoding="utf-8") as f:
            f.write(problem)
    marked = _begun_on(steering, task, role, folder)
    place = "Fix" if role == "fixer" else "Round"
    what_for = [("For", each["for"])] if "for" in each else []
    rests_on = [("Rests on", line) for line in each.get("rests_on", [])]
    kept = [("Steering", work.steering), ("Kind", each["kind"]), (place, folder), *practices]
    return marked, _line(role, folder, [*given, *what_for, *rests_on, *kept], plugin_root)


def _evaluation_started(
    work: WorkPlace,
    steering: Steering,
    each: dict[str, Any],
    given: list[tuple[str, str]],
    plugin_root: str,
) -> tuple[Steering, str]:
    task, role = each["id"], "evaluator"
    root = rounds.folder_of(work, task)
    schemas = schema_folder(plugin_root)
    entry = each.get("entry")
    folder = os.path.join(root, entry) if entry else _entry(root, role, each, schemas)
    _refused_with_nothing_to_test(task, folder, schemas)
    judges = _judges_by(work, plugin_root, steering, each, folder)
    given = [("Work", work.folder), *given, *_aim(steering)]
    given += [("Round", folder), ("Judges by", judges)]
    given += _before(folder)
    return _begun_on(steering, task, role, folder), _line(role, folder, given, plugin_root)


def _begun_on(steering: Steering, task: str, role: str, folder: str) -> Steering:
    marked = running.begun(steering, task, role=role)
    progress.task_of(marked, task)["entry"] = os.path.basename(folder)
    return marked


def _refused_with_nothing_to_test(task: str, folder: str, schemas: str) -> None:
    given = rounds.given(folder)
    if rounds.PLAY not in given or "evaluator" in given:
        return
    if not rounds.result(folder, rounds.PLAY, schemas)["hypotheses"]:
        raise Wrong(
            f"task {task}'s play in {folder} has no hypothesis, so there's nothing to test; say by"
            " `steering weigh` that it's completed, or who takes it next"
        )


def keep_what_stood(work: WorkPlace, steering: Steering, part: str, host: Host) -> None:
    if {"part": part, "role": "refactorer"} not in steering.get("running", []):
        return
    path = os.path.join(
        rounds.folder_of(work, part), progress.task_of(steering, part)["entry"], _STOOD
    )
    if not os.path.isfile(path):
        commit = worktree.snapshot(work.worktree, host)
        with open(path, "w", encoding="utf-8") as f:
            f.write(f"{commit}\n{unseen.head(work, host)}\n")


def _before(folder: str) -> list[tuple[str, str]]:
    path = os.path.join(folder, _STOOD)
    if not os.path.isfile(path):
        return []
    with open(path, encoding="utf-8") as f:
        commit, *pushed = f.read().split()
    said = f"the commit {commit} holds the repository as it stood before the refactoring"
    said += f"; read a file of it by `git show {commit}:<path>`"
    for beneath in pushed:
        said += f"; where another computer made it and it isn't here, read {beneath} in its place"
        said += ", which lacks what wasn't committed then"
    return [("Before the refactoring", said)]


def startable(work: WorkPlace, steering: Steering, task: str) -> dict[str, Any]:
    each = progress.task_of(steering, task)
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
    if pending.held_back(steering) and not rounds.begun(work, task):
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
    paths = [of_a_kind(work, plugin_root, kind) for kind in kinds.given(steering["flow"], each)]
    if role != "refactorer":
        return [("Best practice", path) for path in paths]
    return [
        ("Refactor best practice", of_a_kind(work, plugin_root, each["refactor"])),
        *[("Kind's best practice", path) for path in paths],
    ]


def _problem(words: str) -> str:
    if not words.strip():
        raise Wrong(
            "the problem's words are empty; give them on stdin, the user's in clear words or a"
            " finding as it stands"
        )
    return words if words.endswith("\n") else words + "\n"


def _line(role: str, folder: str, given: list[tuple[str, str]], plugin_root: str) -> str:
    says = f"{_by_principles(plugin_root)}, then {_left(folder, given)}: it holds what you get."
    return f"{_AGENT.format(role)}\t{says}\n"


def _left(folder: str, given: list[tuple[str, str]]) -> str:
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, _GIVEN)
    with open(path, "w", encoding="utf-8") as f:
        f.writelines(f"{name}: {value}\n" for name, value in given)
    return path


def _entry(root: str, role: str, each: dict[str, Any], schemas: str) -> str:
    sort = _SORT[role]
    entry = each.get("entry", "")
    if entry.endswith(f"-{sort}"):
        return os.path.join(root, entry)
    made = rounds.entries(root, schemas)
    folder = os.path.join(root, rounds.named(made[-1].number + 1 if made else 1, sort))
    os.makedirs(folder, exist_ok=True)
    return folder


def of_a_task(
    work: WorkPlace, plugin_root: str, steering: Steering, task: str
) -> list[tuple[str, str]]:
    each = progress.task_of(steering, task)
    return _practices(work, plugin_root, steering, each, roles.next_role(each))


def of_a_kind(work: WorkPlace, plugin_root: str, kind: str) -> str:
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
    read = {kind: practice.read(of_a_kind(work, plugin_root, kind)) for kind in made_by}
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
