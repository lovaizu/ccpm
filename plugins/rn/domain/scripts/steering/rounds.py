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
REFACTOR = "refactor"
FIX = "fix"
RESULTS = {
    "generator": ("generator.json", "generator-round.schema.json"),
    "evaluator": ("evaluator.json", "evaluator-round.schema.json"),
    "refactorer": ("refactorer.json", "generator-round.schema.json"),
    "fixer": ("fixer.json", "generator-round.schema.json"),
}
_NAMED = re.compile(rf"([0-9]{{2,}})-({CONTENT}|{REFACTOR}|{FIX})")


class Entry(NamedTuple):
    sort: str
    number: int
    results: dict[str, dict[str, Any]]


class Stand(NamedTuple):
    entry_under_way: str | None
    waits_on_role: str | None
    has_result: bool


def folder_of(work: WorkPlace, task: str) -> str:
    return os.path.join(work.tasks, task)


def named(number: int, sort: str) -> str:
    return f"{number:02d}-{sort}"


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
    return {role: result(folder, role, schemas) for role in roles_with_a_result_file(folder)}


def result(folder: str, role: str, schemas: str) -> dict[str, Any]:
    file, schema = RESULTS[role]
    path = os.path.join(folder, file)
    return form.held(path, os.path.join(schemas, schema), f"the {role}'s result")


def roles_with_a_result_file(folder: str) -> list[str]:
    return [
        role for role, (file, _) in RESULTS.items() if os.path.isfile(os.path.join(folder, file))
    ]


def evaluated_rounds(work: WorkPlace, task: str) -> int:
    file, _ = RESULTS["evaluator"]
    return len(glob.glob(os.path.join(folder_of(work, task), f"*-{CONTENT}", file)))


def stands(work: WorkPlace, tasks: Iterable[dict[str, Any]]) -> dict[str, Stand]:
    return {each["id"]: _stand(work, each) for each in tasks}


def _stand(work: WorkPlace, task: dict[str, Any]) -> Stand:
    root = folder_of(work, task["id"])
    has_result = any(roles_with_a_result_file(each) for each in glob.glob(os.path.join(root, "*")))
    entry = task.get("entry")
    waits_on = None if entry is None else _waits_on(task, os.path.join(root, entry))
    return Stand(None if waits_on is None else entry, waits_on, has_result)


def _waits_on(task: dict[str, Any], folder: str) -> str | None:
    role = roles.next_role(task)
    if role != "orchestrator":
        return role
    ended = roles_with_a_result_file(folder)
    round_is_over = ended[-1:] == ["evaluator"]
    if not ended or round_is_over:
        return None
    role_that_asked_a_point = ended[-1]
    return role_that_asked_a_point
