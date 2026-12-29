from __future__ import annotations

import contextlib
import json
import os
from typing import NamedTuple

from records import piece as piece_record

SESSIONS = "sessions"
MENDS = "mends"
KEPT = "kept"


class Piece(NamedTuple):
    repository: str
    branch: str
    checkout: str

    @property
    def named(self) -> str:
        return piece_record.named(self.repository, self.branch)


class Place(NamedTuple):
    piece: Piece
    worktree: str
    way: str
    ids: dict[str, str]


def write(data: str, place: Place, kind: str) -> None:
    path = _path_of(data, place.piece.repository, place.piece.branch, kind)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    held = {
        **place.piece._asdict(),
        "worktree": place.worktree,
        "way": place.way,
        "ids": place.ids,
    }
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(held, indent=2) + "\n")


def read(data: str, repository: str, branch: str, kind: str) -> Place | None:
    path = _path_of(data, repository, branch, kind)
    return _held_at(path) if os.path.isfile(path) else None


def listed(data: str, kind: str) -> list[Place]:
    found = [
        _held_at(os.path.join(top, name))
        for top, _, names in os.walk(os.path.join(data, kind))
        for name in names
    ]
    return sorted(found, key=lambda each: (each.piece.repository, each.piece.branch))


def session_at(data: str, folder: str) -> Place | None:
    return next((each for each in listed(data, SESSIONS) if _inside(folder, each.worktree)), None)


def remove(data: str, piece: Piece, kind: str) -> None:
    with contextlib.suppress(FileNotFoundError):
        os.remove(_path_of(data, piece.repository, piece.branch, kind))


def _path_of(data: str, repository: str, branch: str, kind: str) -> str:
    return os.path.join(data, kind, piece_record.path_of(repository, branch))


def _held_at(path: str) -> Place:
    with open(path, encoding="utf-8") as f:
        held = json.load(f)
    piece = Piece(held["repository"], held["branch"], held["checkout"])
    return Place(piece, held["worktree"], held["way"], held["ids"])


def _inside(path: str, folder: str) -> bool:
    path, folder = os.path.realpath(path), os.path.realpath(folder)
    return os.path.commonpath([path, folder]) == folder
