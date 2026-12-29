from __future__ import annotations

import os
import shutil
from typing import Any, NamedTuple

import form
from place import WorkPlace

from steering import (
    closed,
    designing,
    findings,
    flow,
    kept,
    planning,
    progress,
    roles,
    rounds,
    running,
)


class Untaken(NamedTuple):
    words_on_one_line: str
    closed: bool


def designed(work: WorkPlace, schemas: str) -> None:
    with kept.alone(work):
        design = form.held(work.design, os.path.join(schemas, "design.schema.json"), "the design")
        steering = designing.designed(kept.held(work, schemas), design)
        steering = findings.by_a_new_design(running.done(steering, "architect"))
        kept.written(work, flow.advanced(steering))
        shutil.rmtree(os.path.dirname(work.design))


def planned(work: WorkPlace, schemas: str) -> None:
    with kept.alone(work):
        plan = form.held(work.plan, os.path.join(schemas, "plan.schema.json"), "the plan")
        held = kept.held(work, schemas)
        steering, ended = planning.planned(
            held, plan, closed.held(work, schemas), rounds.stands(work, held["tasks"], schemas)
        )
        steering = running.done(steering, "decomposer")
        left = {each["id"] for each in steering["tasks"]}
        for part in {each["id"] for each in held["tasks"]} - left:
            steering = running.done(steering, part)
        if steering["tasks"]:
            steering = flow.phased(steering)
            for of_the_last_test in ("judged", "mended", "remedied"):
                steering.pop(of_the_last_test, None)
        kept.written(work, flow.advanced(steering))
        closed.added(work, ended, schemas)
        shutil.rmtree(os.path.dirname(work.plan))


def found(work: WorkPlace, role: str, schemas: str) -> None:
    with kept.alone(work):
        kept.written(work, findings.taken_in(work, kept.held(work, schemas), role, schemas))
        findings.cleared(work, role)


def untaken(work: WorkPlace, folder: str, record: str, schemas: str) -> Untaken | None:
    role = roles.role_of(record)
    task, entry = os.path.relpath(folder, work.tasks).split(os.sep)
    with kept.alone(work):
        how = closed.how(work, task, schemas)
        if how is not None:
            closed.cleared(work, task)
            return Untaken(
                f"{_not_taken(task, entry, role)} the task has closed as {how}. Where the work"
                " still needs what the role made, found, or asks, give that by `steering plan`,"
                " for the decomposer to give it a new task.",
                closed=True,
            )
        result = rounds.result(folder, record, schemas)
        if not os.path.isfile(work.steering):
            return None
        held = kept.held(work, schemas)
        why = _left(held, task, folder, record)
        if why is not None:
            if {"part": task, "role": role} in held.get("running", []):
                kept.written(work, running.done(held, task))
            return Untaken(
                f"{_not_taken(task, entry, role)} {why}. To go on from what the role left in the"
                f" worktree, say by `steering weigh` who takes task {task} next, or that it's"
                " completed where what was made holds.",
                closed=False,
            )
        steering, completed = progress.after_result(
            held, task, record, result, rounds.evaluated(work, task)
        )
        steering = running.done(steering, task)
        closed.added(work, completed, schemas)
        steering = flow.advanced(steering)
        if steering != held:
            kept.written(work, steering)
        return None


def _not_taken(task: str, entry: str, role: str) -> str:
    return f"The steering didn't take the {role}'s result in {entry} of task {task}, as"


def _left(steering: dict[str, Any], task: str, folder: str, record: str) -> str | None:
    entry = os.path.basename(folder)
    if not any(each["id"] == task and each.get("entry") == entry for each in steering["tasks"]):
        return f"the task has let go of {entry}"
    given = rounds.given(folder)
    if given[-1] != record:
        return f"{entry} already holds the {roles.role_of(given[-1])}'s later result"
    return None
