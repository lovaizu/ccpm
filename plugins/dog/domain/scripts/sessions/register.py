"""The record, in dog's data folder, of each worktree that dog has on this computer and what runs
in it, so that a later run of sessions stops, starts again, or removes it the way it was made, the
knowledge hook finds the piece of the session it runs in, and the watch knows the pull requests to
look at."""

from __future__ import annotations

import contextlib
import json
import os
from typing import NamedTuple

from records import piece as piece_record

# Each piece's worktree that its session runs in.
SESSIONS = "sessions"
# Each mend's worktree, kept apart from the sessions, so that no session's subcommand takes a mend
# for a piece.
MENDS = "mends"
# Each piece's worktree with no session in it, which a stop kept or session ready made, kept apart
# from the sessions, as no session runs the piece here until its next start: no watch looks at its
# pull request, and no conversation in it is the piece's session.
KEPT = "kept"


class Piece(NamedTuple):
    repository: str
    branch: str
    checkout: str
    """The user's checkout of the repository on this computer, from which the worktree is made."""

    @property
    def named(self) -> str:
        return piece_record.named(self.repository, self.branch)


class Place(NamedTuple):
    piece: Piece
    worktree: str
    way: str
    """Which tool made it or runs its session, so that each later step goes through that tool."""
    ids: dict[str, str]
    """What that tool names the session or its workspace by, none where it has none yet."""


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
