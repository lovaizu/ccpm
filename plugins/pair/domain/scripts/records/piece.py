"""A piece's record: where it lies in the private repository, its form, and which computer may
write it, so that a piece runs on one computer at a time and moves only whole."""

from __future__ import annotations

import json
import os
import re
from typing import NamedTuple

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
            f"{path} isn't a piece's record of pair's, which holds computer, waiting, and pushed"
            " alone."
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
    _run_here(held, name, computer)
    return Record(computer, waiting=False, pushed=False)


def waited(held: Record | None, name: str, computer: str, pushed: bool) -> Record:
    _run_here(held, name, computer)
    return Record(computer, waiting=True, pushed=pushed)


def stopped(held: Record | None, name: str, computer: str) -> Record:
    return _run_here(held, name, computer)._replace(computer=None, pushed=True)


def ended(held: Record | None, name: str, computer: str) -> Record:
    return _run_here(held, name, computer)


def _run_here(held: Record | None, name: str, computer: str) -> Record:
    if held is None:
        raise Refused(f"{name} isn't under way: take it first.")
    if held.computer is None:
        raise Refused(f"{name} was stopped and runs on no computer: take it first.")
    if held.computer != computer:
        raise Refused(f"{name} runs on {held.computer}, not on this computer, {computer}.")
    return held


def _is_branch(name: str) -> bool:
    return all(map(_PART.match, name.split("/")))


def _in_form(held: object) -> Record | None:
    if not (isinstance(held, dict) and set(held) == set(Record._fields)):
        return None
    record = Record(held["computer"], held["waiting"], held["pushed"])
    kinds = (type(record.waiting), type(record.pushed))
    return record if kinds == (bool, bool) and _is_computer(record.computer) else None


def _is_computer(held: object) -> bool:
    return held is None or (isinstance(held, str) and held != "")
