from __future__ import annotations

import os
from typing import Any, NamedTuple

from place import WorkPlace

from steering import closed, flow, kept, record, rounds


class Untaken(NamedTuple):
    line: str
    closed: bool


def untaken(work: WorkPlace, folder: str, role: str, schemas: str) -> Untaken | None:
    task, entry = os.path.relpath(folder, work.tasks).split(os.sep)
    with kept.one_writer_at_a_time(work):
        how = closed.how(work, task, schemas)
        if how is not None:
            closed.rounds_removed(work, task)
            return Untaken(
                f"{_not_taken(task, entry, role)} the task has closed as {how}. Where the work"
                " still needs what the role made, found, or asks, give an aim with a new task for"
                " it.",
                closed=True,
            )
        result = rounds.result(folder, role, schemas)
        before_the_first_aim = not os.path.isfile(work.steering)
        if before_the_first_aim:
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
        steering, completed = record.moved(
            held, task, role, result, rounds.evaluated_rounds(work, task)
        )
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
    latest = rounds.roles_with_a_result_file(folder)[-1]
    if latest != role:
        return f"{entry} already holds the {latest}'s later result"
    return None
