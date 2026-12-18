"""The record, in pair's data folder, of each piece's session that runs on this computer, so that
a later run of sessions drives the session the way it started, and the notice hook finds the piece
of the session it runs in."""

from __future__ import annotations

import contextlib
import json
import os
from typing import Callable, NamedTuple

from records.piece import path_of as _path_in_work

FOLDER = "sessions"
# Each mend's worktree kept apart from the sessions, so that no session's subcommand or notice
# takes a mend for a piece.
MENDS = "mends"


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
    """What claude takes beyond what each way gives it, so that the session loads pair as pair's
    conversation does."""
    worktree: str
    """Where the sessions script makes the worktree, where no tool makes it."""

    def at_a_question(self) -> str:
        """What the user does where Claude Code asks its question before the session's first
        word, as trusting the checkout trusts each worktree of it."""
        return (
            "Claude Code asks a question as it starts, such as whether to trust the repository:"
            f" run claude in {self.piece.checkout} once, answer it, and start the session again"
        )


Keep = Callable[[Session], None]
"""Keeps the session's record before its first word, so that the notice hook of the turn that the
word starts finds the piece."""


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


def find(data: str, folder: str) -> Session | None:
    for top, _, names in os.walk(os.path.join(data, FOLDER)):
        for name in names:
            session = _read(os.path.join(top, name))
            if session and _inside(folder, session.worktree):
                return session
    return None


def listing(data: str) -> list[Session]:
    """Each session on this computer, in the order of repository and branch."""
    found = []
    for top, _, names in os.walk(os.path.join(data, FOLDER)):
        found += [_read(os.path.join(top, name)) for name in names]
    sessions = [each for each in found if each is not None]
    return sorted(sessions, key=lambda each: (each.piece.repository, each.piece.branch))


def remove(data: str, piece: Piece, kept: str = FOLDER) -> None:
    with contextlib.suppress(FileNotFoundError):
        os.remove(path_of(data, piece.repository, piece.branch, kept))


def _read(path: str) -> Session | None:
    if not os.path.isfile(path):
        return None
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
