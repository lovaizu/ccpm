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
    record["tasks"] = [*record["tasks"], *tasks]
    if opportunities:
        record["opportunities"] = [*record.get("opportunities", []), *opportunities]
    kept.replaced_whole(work.closed, record)
    for each in tasks:
        rounds_removed(work, each["id"])


def rounds_removed(work: WorkPlace, task: str) -> None:
    folder = rounds.folder_of(work, task)
    if os.path.isdir(folder):
        shutil.rmtree(folder)


def _record(work: WorkPlace, schemas: str) -> dict[str, Any]:
    if not os.path.isfile(work.closed):
        return {"tasks": []}
    schema = os.path.join(schemas, "closed.schema.json")
    return form.held(work.closed, schema, "the closed record", older.closed)
