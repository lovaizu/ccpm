"""A piece's record: where it lies in the private repository, its form, and which computer may
write it, so that a piece runs on one computer at a time, moves only once a stop left it whole on
GitHub, and goes on as the last conversation of dog left it."""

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
    evaluations: tuple[str, ...] = ()
    arrangements: tuple[str, ...] = ()
    progress: str | None = None


_LISTS = ("evaluations", "arrangements")
_NOTED = {*_LISTS, "progress"}
# What pair's records held for its notice hooks, read so that each piece that pair kept goes on,
# and left out of each record that dog writes, as dog reads neither.
_PAIRS_OWN = {"waiting", "pushed"}
_NOTE_FORM = (
    "the note must be a JSON object of one or more of evaluations, what the user checks before the"
    " piece's merge, and arrangements, how the piece's work goes, each a list of a sentence each,"
    " and progress, how far the piece got and what's next as a string, such as"
    ' {"progress": "The CSV export is built; its tests come next."}, as'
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


def write(path: str, record: Record) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(record._asdict(), indent=2) + "\n")


def taken(held: Record | None, name: str, computer: str) -> Record:
    if held is None:
        return Record(computer)
    if held.computer not in (None, computer):
        raise Refused(
            f"{name} runs on {held.computer}, and moves to this computer only once /dog:dn there"
            " has left all it made on GitHub."
        )
    return held._replace(computer=computer)


def running_here(held: Record | None, name: str, computer: str) -> Record:
    under_way = _under_way(held, name)
    if under_way.computer is None:
        raise Refused(f"{name} was stopped and runs on no computer: take it first.")
    return _here(under_way, name, computer)


def stopped(held: Record | None, name: str, computer: str) -> Record:
    return running_here(held, name, computer)._replace(computer=None)


def never_started(held: Record | None, name: str, computer: str) -> None:
    """No record, as the take before the piece's first start made the one held, and a piece whose
    session never started holds nothing more."""
    running_here(held, name, computer)


def ended(held: Record | None, name: str, computer: str) -> Record:
    """Ended where it runs on no computer too, as its pull request may be merged or closed while
    no session runs it."""
    return _here(_under_way(held, name), name, computer)


def noted(held: Record | None, name: str, computer: str, note: Mapping[str, Any]) -> Record:
    """Kept for a stopped piece too, so that what the user settled while it runs nowhere holds
    once it starts again."""
    return _here(_under_way(held, name), name, computer)._replace(**note)


def given(held: Record | None, name: str) -> Record:
    return _under_way(held, name)


def note_from(text: str) -> dict[str, Any]:
    try:
        read_note = json.loads(text)
    except ValueError as error:
        raise Refused(f"the note isn't JSON: {error}.") from None
    if not _is_note(read_note):
        raise Refused(_NOTE_FORM)
    held_secret = secret.found_in(text)
    if held_secret:
        raise Refused(
            f"the note holds what looks like {held_secret}, and dog keeps no secret in the"
            " private repository. Write the note without it."
        )
    return {field: tuple(value) if field in _LISTS else value for field, value in read_note.items()}


def _under_way_at(path: str, work: str) -> UnderWay:
    parts = os.path.relpath(path, work).split(os.sep)
    repository, branch = "/".join(parts[:2]), "/".join(parts[2:]).removesuffix(".json")
    if not (path.endswith(".json") and is_repository(repository) and _is_branch(branch)):
        raise CantRun(
            f"{path} isn't a piece's record of dog's, which lies at"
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
            f"{path} isn't a piece's record of dog's, which holds computer, with or without"
            " evaluations, arrangements, and progress, and nothing else."
        )
    return record


def _here(held: Record, name: str, computer: str) -> Record:
    if held.computer not in (None, computer):
        raise Refused(f"{name} runs on {held.computer}, not on this computer, {computer}.")
    return held


def _under_way(held: Record | None, name: str) -> Record:
    if held is None:
        raise Refused(f"{name} isn't under way: take it first.")
    return held


def _is_branch(name: str) -> bool:
    return all(map(_PART.match, name.split("/")))


def _in_form(held: object) -> Record | None:
    if not (isinstance(held, dict) and "computer" in held):
        return None
    if not set(held) <= {*Record._fields, *_PAIRS_OWN}:
        return None
    evaluations, arrangements = (held.get(field, []) for field in _LISTS)
    progress = held.get("progress")
    in_form = (
        _is_computer(held["computer"])
        and _are_sentences(evaluations)
        and _are_sentences(arrangements)
        and (progress is None or _is_progress(progress))
        and all(isinstance(held.get(field, False), bool) for field in _PAIRS_OWN)
    )
    if not in_form:
        return None
    return Record(held["computer"], tuple(evaluations), tuple(arrangements), progress)


def _is_note(held: object) -> bool:
    return (
        isinstance(held, dict)
        and len(held) > 0
        and set(held) <= _NOTED
        and all(_are_sentences(held.get(field, [])) for field in _LISTS)
        and ("progress" not in held or _is_progress(held["progress"]))
    )


def _are_sentences(held: object) -> bool:
    return isinstance(held, list) and all(isinstance(each, str) and each.strip() for each in held)


def _is_progress(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def _is_computer(held: object) -> bool:
    return held is None or (isinstance(held, str) and held != "")
