"""Where each Round and each Fix of a task lies in the work's folder, and what it holds. Its number
comes first in its folder's name, so that they list in the order made."""

from __future__ import annotations

import glob
import os
import re
from collections.abc import Iterable
from typing import Any, NamedTuple

import form
from fault import Wrong
from place import WorkPlace

from steering import roles

CONTENT = "content"
REFACTOR = roles.REFACTOR
FIX = "fix"
# In the order in which the roles of one entry give their results.
RESULTS = {
    "generator": ("generator.json", "generator-round.schema.json"),
    "refactorer": ("refactorer.json", "generator-round.schema.json"),
    "evaluator": ("evaluator.json", "evaluator-round.schema.json"),
    "fixer": ("fixer.json", "generator-round.schema.json"),
}
_NAMED = re.compile(rf"([0-9]{{2,}})-({CONTENT}|{REFACTOR}|{FIX})")


class Entry(NamedTuple):
    sort: str
    number: int
    results: dict[str, dict[str, Any]]


class Stand(NamedTuple):
    waits_on_role: str | None
    has_result: bool


def folder_of(work: WorkPlace, task: str) -> str:
    return os.path.join(work.tasks, task)


def named(number: int, sort: str) -> str:
    return f"{number:02d}-{sort}"


def begun(work: WorkPlace, task: str) -> bool:
    root = folder_of(work, task)
    return os.path.isdir(root) and any(_NAMED.fullmatch(each) for each in os.listdir(root))


def faults(work: WorkPlace, schemas: str) -> list[str]:
    found = []
    for root in sorted(glob.glob(os.path.join(work.tasks, "*"))):
        try:
            entries(root, schemas)
        except Wrong as why:
            found.append(str(why))
    return found


def entries(root: str, schemas: str) -> list[Entry]:
    names = os.listdir(root) if os.path.isdir(root) else []
    found = sorted((int(m[1]), m[2], name) for name in names if (m := _NAMED.fullmatch(name)))
    return [
        Entry(sort, number, results(os.path.join(root, name), schemas))
        for number, sort, name in found
    ]


def results(folder: str, schemas: str) -> dict[str, dict[str, Any]]:
    return {role: result(folder, role, schemas) for role in given(folder)}


def result(folder: str, role: str, schemas: str) -> dict[str, Any]:
    file, schema = RESULTS[role]
    path = os.path.join(folder, file)
    return form.held(path, os.path.join(schemas, schema), f"the {role}'s result")


def given(folder: str) -> list[str]:
    """Read by the files' names alone, as another role may still be writing its own."""
    return [
        role for role, (file, _) in RESULTS.items() if os.path.isfile(os.path.join(folder, file))
    ]


def evaluated(work: WorkPlace, task: str) -> int:
    """Counted from the Rounds, so that one whose evaluator ends again counts once."""
    file, _ = RESULTS["evaluator"]
    return sum(
        len(glob.glob(os.path.join(folder_of(work, task), f"*-{sort}", file)))
        for sort in (CONTENT, REFACTOR)
    )


def stands(work: WorkPlace, tasks: Iterable[dict[str, Any]]) -> dict[str, Stand]:
    return {each["id"]: _stand(work, each) for each in tasks}


def _stand(work: WorkPlace, task: dict[str, Any]) -> Stand:
    root = folder_of(work, task["id"])
    has_result = any(given(each) for each in glob.glob(os.path.join(root, "*")))
    entry = task.get("entry")
    waits_on = None if entry is None else _waits_on(task, os.path.join(root, entry))
    return Stand(waits_on, has_result)


def _waits_on(task: dict[str, Any], folder: str) -> str | None:
    role = roles.next_role(task)
    if role != "orchestrator":
        return role
    # The orchestrator weighs either an evaluator's findings, which end the Round, or a point, whose
    # role goes on once it has the answer.
    last = given(folder)[-1:]
    return None if last in ([], ["evaluator"]) else last[0]
