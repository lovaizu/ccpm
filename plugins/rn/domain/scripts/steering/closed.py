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
    """Raises Wrong where closed.json isn't JSON or leaves its schema."""
    if not os.path.isfile(work.closed):
        return []
    schema = os.path.join(schemas, "closed.schema.json")
    found = form.held(work.closed, schema, "closed tasks", older.read)
    return list(found["tasks"])


def added(work: WorkPlace, tasks: list[dict[str, Any]], schemas: str) -> None:
    """Also removes each task's Rounds and Fixes. Raises Wrong as `held` does."""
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
