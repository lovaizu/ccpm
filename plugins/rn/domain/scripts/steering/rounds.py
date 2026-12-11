"""Decides where each Round and each Fix of a task lies in the work's folder and what it holds:
`tasks/<id>/<nn>-<stage>/`, `<id>` the task's, `<nn>` its number among the task's Rounds and Fixes,
two digits from 01 in the order made, first so that they list in that order, and `<stage>`
`content` or `refactor` for a Round and `fix` for a Fix; each holding the role's result, and a Fix
its problem in `problem.md`."""

from __future__ import annotations

import glob
import os
import re
from typing import Any, NamedTuple

import form
from fault import Wrong
from place import WorkPlace

# The stages of a deliverable's course, as each folder's name begins.
CONTENT = "content"
REFACTOR = "refactor"
FIX = "fix"
# Each role's result in a folder, by its file's name, with the schema it holds to.
RESULTS = {
    "generator": ("generator.json", "generator-round.schema.json"),
    "evaluator": ("evaluator.json", "evaluator-round.schema.json"),
    "refactorer": ("refactorer.json", "generator-round.schema.json"),
    "fixer": ("fixer.json", "generator-round.schema.json"),
}
_NAMED = re.compile(rf"([0-9]{{2,}})-({CONTENT}|{REFACTOR}|{FIX})")


class Entry(NamedTuple):
    """One Round or Fix of a task, its results by role."""

    stage: str
    number: int
    folder: str
    results: dict[str, dict[str, Any]]


def folder_of(work: WorkPlace, task: str) -> str:
    return os.path.join(work.tasks, task)


def named(number: int, stage: str) -> str:
    return f"{number:02d}-{stage}"


def faults(work: WorkPlace, schemas: str) -> list[str]:
    """Each result of the work that leaves its schema."""
    found = []
    for root in sorted(glob.glob(os.path.join(work.tasks, "*"))):
        try:
            entries(root, schemas)
        except Wrong as why:
            found.append(str(why))
    return found


def entries(root: str, schemas: str) -> list[Entry]:
    """Each Round and Fix of the task, in the order made. Raises Wrong where a result leaves its
    schema."""
    names = os.listdir(root) if os.path.isdir(root) else []
    found = sorted((int(m[1]), m[2], name) for name in names if (m := _NAMED.fullmatch(name)))
    return [
        _read(os.path.join(root, name), stage, number, schemas) for number, stage, name in found
    ]


def _read(folder: str, stage: str, number: int, schemas: str) -> Entry:
    return Entry(stage, number, folder, results(folder, schemas))


def results(folder: str, schemas: str) -> dict[str, dict[str, Any]]:
    """Each role's result in the folder, by role. Raises Wrong where one leaves its schema."""
    found = {}
    for role, (file, schema) in RESULTS.items():
        path = os.path.join(folder, file)
        if os.path.isfile(path):
            found[role] = form.held(path, os.path.join(schemas, schema), f"the {role}'s result")
    return found
