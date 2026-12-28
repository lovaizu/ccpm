"""Whether the work goes on from what a role ends with, and what the orchestrator is told where it
doesn't."""

from __future__ import annotations

import os
import shutil
from typing import Any, NamedTuple

import form
from place import WorkPlace

from steering import closed, designing, flow, kept, record, rounds, running


class Untaken(NamedTuple):
    # One line, so that a role hands it on whole.
    words: str
    closed: bool


def designed(work: WorkPlace, schemas: str) -> None:
    with kept.alone(work):
        design = form.held(work.design, os.path.join(schemas, "design.schema.json"), "the design")
        steering = designing.designed(kept.held(work, schemas), design)
        steering = running.done(steering, "architect")
        kept.written(work, flow.moved(steering))
        shutil.rmtree(os.path.dirname(work.design))


def planned(work: WorkPlace, schemas: str) -> None:
    with kept.alone(work):
        plan = form.held(work.plan, os.path.join(schemas, "plan.schema.json"), "the plan")
        held = kept.held(work, schemas)
        steering, ended = record.planned(
            held, plan, closed.held(work, schemas), rounds.stands(work, held["tasks"])
        )
        steering = running.done(steering, "decomposer")
        left = {each["id"] for each in steering["tasks"]}
        for part in {each["id"] for each in held["tasks"]} - left:
            steering = running.done(steering, part)
        # So that a plan of no task is taken even where the flow ended while its decomposer ran.
        if steering["tasks"]:
            steering = flow.phased(steering)
        kept.written(work, flow.moved(steering))
        closed.added(work, ended, schemas)
        shutil.rmtree(os.path.dirname(work.plan))


def found(work: WorkPlace, role: str, schemas: str) -> None:
    with kept.alone(work):
        kept.written(work, running.done(kept.held(work, schemas), role))


def untaken(work: WorkPlace, folder: str, role: str, schemas: str) -> Untaken | None:
    task, entry = os.path.relpath(folder, work.tasks).split(os.sep)
    with kept.alone(work):
        how = closed.how(work, task, schemas)
        if how is not None:
            # What a role writes once its task closed would else stay among the work's records.
            closed.cleared(work, task)
            return Untaken(
                f"{_not_taken(task, entry, role)} the task has closed as {how}. Where the work"
                " still needs what the role made, found, or asks, give that by `steering plan`,"
                " for the decomposer to give it a new task.",
                closed=True,
            )
        result = rounds.result(folder, role, schemas)
        # A work with no steering is before its first aim, with no task to move on.
        if not os.path.isfile(work.steering):
            return None
        held = kept.held(work, schemas)
        why = _left(held, task, folder, role)
        if why is not None:
            # The role that ended may be the one that the record says runs, or one before it.
            if {"part": task, "role": role} in held.get("running", []):
                kept.written(work, running.done(held, task))
            return Untaken(
                f"{_not_taken(task, entry, role)} {why}. To go on from what the role left in the"
                f" worktree, give by `steering plan` the role to take task {task} next, or that"
                " it's completed where what was made holds.",
                closed=False,
            )
        steering, completed = record.moved(held, task, role, result, rounds.evaluated(work, task))
        steering = running.done(steering, task)
        closed.added(work, completed, schemas)
        path = os.path.join(folder, rounds.RESULTS[role][0])
        fact = f"task {task}'s {role} ended with {result['result']}: {path}"
        if completed:
            fact += " (the task has closed as completed, and its Rounds are gone)"
        steering = flow.moved(record.with_fact(steering, fact))
        if steering != held:
            kept.written(work, steering)
        return None


def _not_taken(task: str, entry: str, role: str) -> str:
    return f"The steering didn't take the {role}'s result in {entry} of task {task}, as"


def _left(steering: dict[str, Any], task: str, folder: str, role: str) -> str | None:
    entry = os.path.basename(folder)
    if not any(each["id"] == task and each.get("entry") == entry for each in steering["tasks"]):
        return f"the task has let go of {entry}"
    given = rounds.given(folder)
    if given[-1] != role:
        return f"{entry} already holds the {given[-1]}'s later result"
    return None
