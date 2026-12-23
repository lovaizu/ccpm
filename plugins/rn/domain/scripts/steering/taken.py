"""Whether the work goes on from the result that a role ends with, and what the orchestrator is told
where it doesn't."""

from __future__ import annotations

import os
from typing import Any, NamedTuple

from place import WorkPlace

from steering import closed, flow, kept, record, rounds


class Untaken(NamedTuple):
    # One line, so that a role hands it on whole.
    words: str
    closed: bool


def untaken(work: WorkPlace, folder: str, role: str, schemas: str) -> Untaken | None:
    """None where the work goes on from the result."""
    task, entry = os.path.relpath(folder, work.tasks).split(os.sep)
    with kept.alone(work):
        how = closed.how(work, task, schemas)
        if how is not None:
            # What a role writes once its task closed would else stay among the work's records.
            closed.cleared(work, task)
            return Untaken(
                f"{_not_taken(task, entry, role)} the task has closed as {how}. Where the work"
                " still needs what the role made, found, or asks, give an aim with a new task for"
                " it.",
                closed=True,
            )
        result = rounds.result(folder, role, schemas)
        # A work with no steering is before its first aim, with no task to move on.
        if not os.path.isfile(work.steering):
            return None
        held = kept.held(work, schemas)
        why = _left(held, task, folder, role)
        if why is not None:
            return Untaken(
                f"{_not_taken(task, entry, role)} {why}. To go on from what the role left in the"
                f" worktree, give an aim whose task {task} names as its next the role to take it,"
                " or completed where what was made holds.",
                closed=False,
            )
        steering, completed = record.moved(held, task, role, result, rounds.evaluated(work, task))
        closed.added(work, completed, schemas)
        steering = flow.moved(steering)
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
