"""A piece's record: where it lies in the private repository, its form, and which computer may
write it, so that a piece runs on one computer at a time, moves only whole, and goes on as the
last conversation of pair left it."""

from __future__ import annotations

import json
import os
import re
from collections.abc import Mapping
from typing import Any, NamedTuple

from records import secret
from records.fault import CantRun, Refused

WORK = "work"
ARCHIVE = "archive"
# A part of a repository's or a branch's name, which is a folder or a file of the record's path,
# so that no name leads out of work/ or archive/.
_PART = re.compile(r"(?!\.\.?\Z)[\w.+-]+\Z", re.ASCII)


class Record(NamedTuple):
    computer: str | None
    waiting: bool
    pushed: bool
    arrangements: tuple[str, ...] = ()
    progress: str | None = None


# What every record holds, as a pair before arrangements and progress wrote records without them.
_HELD_SINCE_THE_FIRST = {"computer", "waiting", "pushed"}
_NOTED = {"arrangements", "progress"}
_NOTE_FORM = (
    "the note must be a JSON object of arrangements, how pair handles the piece as a list of a"
    " sentence each, progress, how far the piece got and what's next as a string, or both, such"
    ' as {"progress": "The CSV export is built; its tests come next."}, as'
    " domain/schemas/piece.schema.json gives them."
)


class UnderWay(NamedTuple):
    repository: str
    branch: str
    record: Record


def is_repository(name: str) -> bool:
    parts = name.split("/")
    return len(parts) == 2 and all(map(_PART.match, parts))


def path_of(repository: str, branch: str) -> str:
    if not is_repository(repository):
        raise Refused(
            f"{repository!r} isn't a repository of GitHub's, as <owner>/<name>, such as"
            " lovaizu/shop."
        )
    if not _is_branch(branch):
        raise Refused(f"{branch!r} isn't a branch's name, such as 12-invoice-csv.")
    return f"{repository}/{branch}.json"


def under_way(folder: str) -> list[UnderWay]:
    work = os.path.join(folder, WORK)
    found = [
        _under_way_at(os.path.join(top, name), work)
        for top, _, names in os.walk(work)
        for name in names
    ]
    return sorted(found, key=lambda piece: (piece.repository, piece.branch))


def read(path: str) -> Record | None:
    if not os.path.isfile(path):
        return None
    return _held_at(path)


def _under_way_at(path: str, work: str) -> UnderWay:
    parts = os.path.relpath(path, work).split(os.sep)
    repository, branch = "/".join(parts[:2]), "/".join(parts[2:]).removesuffix(".json")
    if not (path.endswith(".json") and is_repository(repository) and _is_branch(branch)):
        raise CantRun(
            f"{path} isn't a piece's record of pair's, which lies at"
            " work/<owner>/<repository>/<branch>.json."
        )
    return UnderWay(repository, branch, _held_at(path))


def _held_at(path: str) -> Record:
    with open(path, encoding="utf-8") as f:
        try:
            held = json.load(f)
        except ValueError:
            held = None
    record = _in_form(held)
    if record is None:
        raise CantRun(
            f"{path} isn't a piece's record of pair's, which holds computer, waiting, and pushed,"
            " with or without arrangements and progress, and nothing else."
        )
    return record


def write(path: str, record: Record) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(record._asdict(), indent=2) + "\n")


def taken(held: Record | None, name: str, computer: str) -> Record:
    if held is None:
        return Record(computer, waiting=False, pushed=True)
    if held.computer not in (None, computer) and not (held.waiting and held.pushed):
        raise Refused(
            f"{name} runs on {held.computer}, and moves only once it waits on its user with all it"
            " made pushed."
        )
    return held._replace(computer=computer)


def ran(held: Record | None, name: str, computer: str) -> Record:
    return _run_here(held, name, computer)._replace(waiting=False, pushed=False)


def waited(held: Record | None, name: str, computer: str, pushed: bool) -> Record:
    return _run_here(held, name, computer)._replace(waiting=True, pushed=pushed)


def stopped(held: Record | None, name: str, computer: str) -> Record:
    return _run_here(held, name, computer)._replace(computer=None, pushed=True)


def ended(held: Record | None, name: str, computer: str) -> Record:
    return _run_here(held, name, computer)


def noted(held: Record | None, name: str, computer: str, note: Mapping[str, Any]) -> Record:
    """Kept for a stopped piece too, so that an arrangement settled while it runs nowhere holds
    once it starts again."""
    under_way = _under_way(held, name)
    if under_way.computer is not None and under_way.computer != computer:
        raise _runs_elsewhere(name, under_way.computer, computer)
    return under_way._replace(**note)


def note_from(text: str) -> dict[str, Any]:
    try:
        held = json.loads(text)
    except ValueError as error:
        raise Refused(f"the note isn't JSON: {error}.") from None
    if not _is_note(held):
        raise Refused(_NOTE_FORM)
    held_secret = secret.found_in(text)
    if held_secret:
        raise Refused(
            f"the note holds what looks like {held_secret}, and pair keeps no secret in the"
            " private repository. Write the note without it."
        )
    return {
        field: tuple(value) if field == "arrangements" else value for field, value in held.items()
    }


def _run_here(held: Record | None, name: str, computer: str) -> Record:
    under_way = _under_way(held, name)
    if under_way.computer is None:
        raise Refused(f"{name} was stopped and runs on no computer: take it first.")
    if under_way.computer != computer:
        raise _runs_elsewhere(name, under_way.computer, computer)
    return under_way


def _under_way(held: Record | None, name: str) -> Record:
    if held is None:
        raise Refused(f"{name} isn't under way: take it first.")
    return held


def _runs_elsewhere(name: str, runs_on: str, computer: str) -> Refused:
    return Refused(f"{name} runs on {runs_on}, not on this computer, {computer}.")


def _is_branch(name: str) -> bool:
    return all(map(_PART.match, name.split("/")))


def _in_form(held: object) -> Record | None:
    if not (isinstance(held, dict) and _HELD_SINCE_THE_FIRST <= set(held) <= set(Record._fields)):
        return None
    arrangements = held.get("arrangements", [])
    progress = held.get("progress")
    kinds = (type(held["waiting"]), type(held["pushed"]))
    in_form = (
        kinds == (bool, bool)
        and _is_computer(held["computer"])
        and _are_arrangements(arrangements)
        and (progress is None or _is_progress(progress))
    )
    if not in_form:
        return None
    return Record(held["computer"], held["waiting"], held["pushed"], tuple(arrangements), progress)


def _is_note(held: object) -> bool:
    return (
        isinstance(held, dict)
        and len(held) > 0
        and set(held) <= _NOTED
        and _are_arrangements(held.get("arrangements", []))
        and ("progress" not in held or _is_progress(held["progress"]))
    )


def _are_arrangements(held: object) -> bool:
    return isinstance(held, list) and all(isinstance(each, str) and each.strip() for each in held)


def _is_progress(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def _is_computer(held: object) -> bool:
    return held is None or (isinstance(held, str) and held != "")
