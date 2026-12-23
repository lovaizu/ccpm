"""A piece's record: where it lies in the private repository, its form, and which computer may
write it, so that a piece runs on one computer at a time, moves only once a stop left it whole on
GitHub, rests while the user has it inactive, and goes on as the last conversation of dog left
it."""

from __future__ import annotations

import json
import os
import re
from collections.abc import Mapping
from typing import Any, NamedTuple

from fault import CantRun, Refused

from records import given
from records.sentences import SETTLED, are_sentences, is_sentence

WORK = "work"
ARCHIVE = "archive"
# A part of a repository's or a branch's name, which is a folder or a file of the record's path,
# so that no name leads out of work/ or archive/.
_PART = re.compile(r"(?!\.\.?\Z)[\w.+-]+\Z", re.ASCII)
_NOTE_FORM = (
    "the note must be a JSON object of one or more of evaluations, what the user checks before the"
    " piece's merge, and arrangements, how the piece's work goes, each a list of a sentence each,"
    " and progress, how far the piece got and what's next as a string, such as"
    ' {"progress": "The CSV export is built; its tests come next."}, as'
    " domain/schemas/piece.schema.json gives them."
)


class Record(NamedTuple):
    computer: str | None
    active: bool = True
    evaluations: tuple[str, ...] = ()
    arrangements: tuple[str, ...] = ()
    progress: str | None = None


class UnderWay(NamedTuple):
    repository: str
    branch: str
    record: Record


def is_repository(name: str) -> bool:
    return len(name.split("/")) == 2 and _is_path(name)


def named(repository: str, branch: str) -> str:
    return f"{repository} {branch}"


def path_of(repository: str, branch: str) -> str:
    if not is_repository(repository):
        raise Refused(
            f"{repository!r} isn't a repository of GitHub's, as <owner>/<name>, such as"
            " lovaizu/shop."
        )
    if not _is_path(branch):
        raise Refused(f"{branch!r} isn't a branch's name, such as 12-invoice-csv.")
    return f"{repository}/{branch}.json"


def all_under_way(clone: str) -> list[UnderWay]:
    work = os.path.join(clone, WORK)
    found = [
        _under_way_at(os.path.join(top, name), work)
        for top, _, names in os.walk(work)
        for name in names
    ]
    return sorted(found, key=lambda piece: (piece.repository, piece.branch))


def read(path: str) -> Record | None:
    return _held_at(path) if os.path.isfile(path) else None


def write(path: str, record: Record) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(record._asdict(), indent=2) + "\n")


def under_way(held: Record | None, piece: str) -> Record:
    if held is None:
        raise Refused(f"{piece} isn't under way: take it first.")
    return held


def taken(held: Record | None, piece: str, computer: str) -> Record:
    if held is None:
        return Record(computer)
    if held.computer not in (None, computer):
        raise Refused(
            f"{piece} runs on {held.computer}, and moves to this computer only once /dog:dn there"
            " has left all it made on GitHub."
        )
    if not held.active:
        raise Refused(
            f"{piece} is inactive, and runs on no computer until the user takes it up again: once"
            " they do, run records piece activate first."
        )
    return held._replace(computer=computer)


def running_here(held: Record | None, piece: str, computer: str) -> Record:
    record = under_way(held, piece)
    if record.computer is None:
        raise Refused(f"{piece} was stopped and runs on no computer: take it first.")
    return _not_elsewhere(record, piece, computer)


def stopped(held: Record | None, piece: str, computer: str) -> Record:
    return running_here(held, piece, computer)._replace(computer=None)


def activated(held: Record | None, piece: str, computer: str) -> Record:
    return _not_elsewhere(under_way(held, piece), piece, computer)._replace(active=True)


def deactivated(held: Record | None, piece: str, computer: str) -> Record:
    record = _not_elsewhere(under_way(held, piece), piece, computer)
    return record._replace(computer=None, active=False)


def never_started(held: Record | None, piece: str, computer: str) -> None:
    """No record, as the take before the piece's first start made the one held, and a piece whose
    session never started holds nothing more."""
    running_here(held, piece, computer)


def ended(held: Record | None, piece: str, computer: str) -> Record:
    """Ended where it runs on no computer too, as its pull request may be merged or closed while
    no session runs it."""
    return _not_elsewhere(under_way(held, piece), piece, computer)


def noted(held: Record | None, piece: str, computer: str, note: Mapping[str, Any]) -> Record:
    """Kept for a stopped piece too, so that what the user settled while it runs nowhere holds
    once it starts again."""
    return _not_elsewhere(under_way(held, piece), piece, computer)._replace(**note)


def note_from(text: str) -> dict[str, Any]:
    note = given.read(text, "note")
    if not _is_note(note):
        raise Refused(_NOTE_FORM)
    given.refuse_secret(text, "note", "Write the note without it.")
    return {field: tuple(value) if field in SETTLED else value for field, value in note.items()}


def _under_way_at(path: str, work: str) -> UnderWay:
    parts = os.path.relpath(path, work).split(os.sep)
    repository, branch = "/".join(parts[:2]), "/".join(parts[2:]).removesuffix(".json")
    if not (path.endswith(".json") and is_repository(repository) and _is_path(branch)):
        raise CantRun(
            f"{path} isn't a piece's record of dog's, which lies at"
            " work/<owner>/<repository>/<branch>.json."
        )
    return UnderWay(repository, branch, _held_at(path))


def _held_at(path: str) -> Record:
    held = _json_at(path)
    if not _in_form(held):
        raise CantRun(
            f"{path} isn't a piece's record of dog's, which holds computer, with or without"
            " active, evaluations, arrangements, and progress, and nothing else."
        )
    evaluations, arrangements = (tuple(held.get(field, [])) for field in SETTLED)
    # A record kept before dog set pieces aside says nothing of it, and its piece is active.
    active = held.get("active", True)
    return Record(held["computer"], active, evaluations, arrangements, held.get("progress"))


def _json_at(path: str) -> Any:
    with open(path, encoding="utf-8") as f:
        try:
            return json.load(f)
        except ValueError:
            return None


def _not_elsewhere(held: Record, piece: str, computer: str) -> Record:
    if held.computer not in (None, computer):
        raise Refused(f"{piece} runs on {held.computer}, not on this computer, {computer}.")
    return held


def _is_path(name: str) -> bool:
    return all(map(_PART.match, name.split("/")))


def _in_form(held: Any) -> bool:
    if not (isinstance(held, dict) and "computer" in held and set(held) <= set(Record._fields)):
        return False
    computer, progress = held["computer"], held.get("progress")
    return (
        (computer is None or (isinstance(computer, str) and computer != ""))
        and isinstance(held.get("active", True), bool)
        and _settled_in_form(held)
        and (progress is None or is_sentence(progress))
    )


def _is_note(held: Any) -> bool:
    return (
        isinstance(held, dict)
        and len(held) > 0
        and set(held) <= {*SETTLED, "progress"}
        and _settled_in_form(held)
        and ("progress" not in held or is_sentence(held["progress"]))
    )


def _settled_in_form(held: dict[str, Any]) -> bool:
    return all(are_sentences(held.get(field, [])) for field in SETTLED)
