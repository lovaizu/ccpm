"""The record, in dog's data folder, of each piece's session, each piece's worktree that a stop
kept, and each mend's worktree on this computer, so that a later run of sessions stops, starts
again, or removes it the way it started, the knowledge hook finds the piece of the session it runs
in, and the watch knows the pull requests to look at."""

from __future__ import annotations

import contextlib
import json
import os
from typing import NamedTuple

from records.piece import path_of as _path_in_work

FOLDER = "sessions"
# Each mend's worktree kept apart from the sessions, so that no session's subcommand takes a mend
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
        return f"{self.repository} {self.branch}"


class Session(NamedTuple):
    piece: Piece
    worktree: str
    way: str
    """Which tool runs the session, so that each later step goes through the tool that started
    it."""
    ids: dict[str, str]
    """What that tool names the session by."""


class Launch(NamedTuple):
    piece: Piece
    word: str
    """The first word, given as the user's own input."""
    claude: tuple[str, ...]
    """What claude takes beyond what each way gives it, so that the session loads dog as dog's
    conversation does and starts with the options that the user wants."""
    worktree: str
    """The worktree that a stop kept or session ready made, or else where the sessions script makes
    the worktree, where no tool makes it."""

    def at_a_question(self) -> str:
        """What the user does where Claude Code asks its question before the session's first
        word, as trusting the checkout trusts each worktree of it."""
        return (
            "Claude Code asks a question as it starts, such as whether to trust the repository:"
            f" have the user run claude in {self.piece.checkout} once and answer it"
        )


def path_of(data: str, repository: str, branch: str, kept: str = FOLDER) -> str:
    return os.path.join(data, kept, _path_in_work(repository, branch))


def write(data: str, session: Session, kept: str = FOLDER) -> None:
    path = path_of(data, session.piece.repository, session.piece.branch, kept)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    held = {
        **session.piece._asdict(),
        "worktree": session.worktree,
        "way": session.way,
        "ids": session.ids,
    }
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(held, indent=2) + "\n")


def read(data: str, repository: str, branch: str, kept: str = FOLDER) -> Session | None:
    return _read(path_of(data, repository, branch, kept))


def listed(data: str, kept: str = FOLDER) -> list[Session]:
    found = [
        _held(os.path.join(top, name))
        for top, _, names in os.walk(os.path.join(data, kept))
        for name in names
    ]
    return sorted(found, key=lambda each: (each.piece.repository, each.piece.branch))


def find(data: str, folder: str) -> Session | None:
    return next((each for each in listed(data) if _inside(folder, each.worktree)), None)


def remove(data: str, piece: Piece, kept: str = FOLDER) -> None:
    with contextlib.suppress(FileNotFoundError):
        os.remove(path_of(data, piece.repository, piece.branch, kept))


def _read(path: str) -> Session | None:
    return _held(path) if os.path.isfile(path) else None


def _held(path: str) -> Session:
    with open(path, encoding="utf-8") as f:
        held = json.load(f)
    return Session(
        Piece(held["repository"], held["branch"], held["checkout"]),
        held["worktree"],
        held["way"],
        held["ids"],
    )


def _inside(path: str, folder: str) -> bool:
    path, folder = os.path.realpath(path), os.path.realpath(folder)
    return os.path.commonpath([path, folder]) == folder
