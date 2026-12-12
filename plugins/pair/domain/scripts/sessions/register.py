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


class Piece(NamedTuple):
    repository: str
    branch: str
    checkout: str
    """The user's checkout of the repository on this computer, from which the worktree is made."""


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


def path_of(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, FOLDER, _path_in_work(repository, branch))


def write(data: str, session: Session) -> None:
    path = path_of(data, session.piece.repository, session.piece.branch)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    held = {**session.piece._asdict(), "worktree": session.worktree, "way": session.way}
    held["ids"] = session.ids
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(held, indent=2) + "\n")


def read(data: str, repository: str, branch: str) -> Session | None:
    return _read(path_of(data, repository, branch))


def find(data: str, folder: str) -> Session | None:
    for top, _, names in os.walk(os.path.join(data, FOLDER)):
        for name in names:
            session = _read(os.path.join(top, name))
            if session and _inside(folder, session.worktree):
                return session
    return None


def remove(data: str, piece: Piece) -> None:
    with contextlib.suppress(FileNotFoundError):
        os.remove(path_of(data, piece.repository, piece.branch))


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
