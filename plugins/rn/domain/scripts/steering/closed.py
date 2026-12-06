"""Decides how the work keeps its closed tasks: each task that a role's result or the
orchestrator's aim completed, or the aim canceled, at `closed.json` beside its steering in the
order it closed, so that no id is given again, and none of its Rounds and Fixes, as no step reads
them once the task closes and the pull request holds only the work's changes."""

from __future__ import annotations

import json
import os
import shutil
from typing import Any

import form
from place import WorkPlace

from steering import older, rounds


def held(work: WorkPlace, schemas: str) -> list[dict[str, Any]]:
    """The work's closed tasks.

    Takes: the work, and the folder of rn's schemas.
    Gives: each closed task, in the order it closed, in this rn's words, as `older.read` gives
    them; none where no task has closed yet.
    Changes: nothing.
    Refuses: Wrong where closed.json isn't JSON or leaves its schema, as `form.held` names it.
    """
    if not os.path.isfile(work.closed):
        return []
    schema = os.path.join(schemas, "closed.schema.json")
    found = form.held(work.closed, schema, "closed tasks", older.read)
    return list(found["tasks"])


def added(work: WorkPlace, tasks: list[dict[str, Any]], schemas: str) -> None:
    """Adds the tasks to the work's closed tasks, after those already there, and removes the
    Rounds and Fixes of each.

    Takes: the work, each task that closed, completed or canceled, in its order, and the folder of
    rn's schemas.
    Gives: nothing.
    Changes: writes closed.json where a task is given, and removes each one's folder of Rounds and
    Fixes, `tasks/<id>/`, where it lies; a task that closed before it started has none.
    Refuses: Wrong where closed.json isn't JSON or leaves its schema, as `held` does.
    """
    if not tasks:
        return
    with_them = {"tasks": [*held(work, schemas), *tasks]}
    with open(work.closed, "w", encoding="utf-8") as f:
        json.dump(with_them, f, indent=2, ensure_ascii=False)
        f.write("\n")
    for each in tasks:
        folder = rounds.folder_of(work, each["id"])
        if os.path.isdir(folder):
            shutil.rmtree(folder)
