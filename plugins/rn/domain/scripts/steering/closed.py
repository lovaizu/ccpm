"""How the work keeps what's over apart from what it goes on from, with each closed task, so that no
id is given again. A closed task keeps none of its Rounds and Fixes, as no step reads them once the
task closes, and the pull request holds only the work's changes."""

from __future__ import annotations

import os
import shutil
from collections.abc import Sequence
from typing import Any

import form
from place import WorkPlace

from steering import kept, older, rounds


def held(work: WorkPlace, schemas: str) -> list[dict[str, Any]]:
    return list(_record(work, schemas)["tasks"])


def how(work: WorkPlace, task: str, schemas: str) -> str | None:
    return next((each["closed"] for each in held(work, schemas) if each["id"] == task), None)


def added(
    work: WorkPlace,
    tasks: list[dict[str, Any]],
    schemas: str,
    opportunities: Sequence[dict[str, Any]] = (),
) -> None:
    if not tasks and not opportunities:
        return
    record = _record(work, schemas)
    # How finely a task was planned, and that a plan was out, tell nothing once it's over.
    over = [
        {key: value for key, value in each.items() if key not in ("coarse", "moved")}
        for each in tasks
    ]
    record["tasks"] = [*record["tasks"], *over]
    if opportunities:
        record["opportunities"] = [*record.get("opportunities", []), *opportunities]
    kept.written_at(work.closed, record)
    for each in tasks:
        cleared(work, each["id"])


def cleared(work: WorkPlace, task: str) -> None:
    folder = rounds.folder_of(work, task)
    if os.path.isdir(folder):
        shutil.rmtree(folder)


def _record(work: WorkPlace, schemas: str) -> dict[str, Any]:
    if not os.path.isfile(work.closed):
        return {"tasks": []}
    schema = os.path.join(schemas, "closed.schema.json")
    return form.held(work.closed, schema, "the closed record", older.closed)
