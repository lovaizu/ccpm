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
FIX = roles.FIX
PLAY = roles.PLAY
RESULTS = {
    "generator": ("generator.json", "generator-round.schema.json"),
    "refactorer": ("refactorer.json", "generator-round.schema.json"),
    "fixer": ("fixer.json", "generator-round.schema.json"),
    PLAY: ("play.json", "play.schema.json"),
    "evaluator": ("evaluator.json", "evaluator-round.schema.json"),
}
_NAMED = re.compile(rf"([0-9]{{2,}})-({CONTENT}|{REFACTOR}|{FIX})")


class Entry(NamedTuple):
    sort: str
    number: int
    results: dict[str, dict[str, Any]]


class Stand(NamedTuple):
    waits_on_role: str | None
    has_result: bool
    mends_that_failed: int = 0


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
    return {record: result(folder, record, schemas) for record in given(folder)}


def result(folder: str, record: str, schemas: str) -> dict[str, Any]:
    file, schema = RESULTS[record]
    path = os.path.join(folder, file)
    what = f"the {roles.role_of(record)}'s result"
    return form.held(path, os.path.join(schemas, schema), what)


def given(folder: str) -> list[str]:
    return [
        record
        for record, (file, _) in RESULTS.items()
        if os.path.isfile(os.path.join(folder, file))
    ]


def evaluated(work: WorkPlace, task: str) -> int:
    return sum(
        bool({PLAY, "evaluator"}.intersection(given(folder)))
        for sort in (CONTENT, REFACTOR)
        for folder in glob.glob(os.path.join(folder_of(work, task), f"*-{sort}"))
    )


def stands(work: WorkPlace, tasks: Iterable[dict[str, Any]], schemas: str) -> dict[str, Stand]:
    return {each["id"]: _stand(work, each, schemas) for each in tasks}


def _stand(work: WorkPlace, task: dict[str, Any], schemas: str) -> Stand:
    root = folder_of(work, task["id"])
    has_result = any(given(each) for each in glob.glob(os.path.join(root, "*")))
    entry = task.get("entry")
    waits_on = None if entry is None else _waits_on(task, os.path.join(root, entry))
    return Stand(waits_on, has_result, _mends_that_failed(entries(root, schemas)))


def _mends_that_failed(made: list[Entry]) -> int:
    failed = 0
    for each in reversed(made):
        if each.sort != FIX or not each.results.get("evaluator", {}).get("more"):
            break
        failed += 1
    return failed


def _waits_on(task: dict[str, Any], folder: str) -> str | None:
    role = roles.next_role(task)
    if role != "orchestrator":
        return role
    last = given(folder)[-1:]
    return None if last in ([], ["evaluator"]) else last[0]
