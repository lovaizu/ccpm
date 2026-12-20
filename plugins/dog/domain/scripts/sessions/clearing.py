"""Which of an ended piece's session, worktree, and branch leave this computer: all three once its
pull request is merged, as the merge holds all its work, and only those the user confirmed once it's
closed without a merge or called off, so that work that never reached GitHub stays the user's.
What stays is no longer dog's, so that no later step of dog acts on it."""

from __future__ import annotations

from collections.abc import Collection, Mapping
from typing import Callable, NamedTuple

from records.fault import Refused

from sessions import checkout, register
from sessions.register import Piece, Session

SESSION = "session"
WORKTREE = "worktree"
BRANCH = "branch"
PARTS = (SESSION, WORKTREE, BRANCH)

End = Callable[[Session], None]


class Way(NamedTuple):
    end: End
    """Ends the session alone."""
    stop: End
    """Ends the session with its worktree."""


def clear(data: str, piece: Piece, parts: Collection[str], ways: Mapping[str, Way]) -> None:
    """`ways` by the name that a session's record keeps of the way that started it."""
    session = register.read(data, piece.repository, piece.branch)
    if session is not None:
        _refuse_what_cant_go(session, parts)
        if WORKTREE in parts:
            ways[session.way].stop(session)
        elif SESSION in parts:
            ways[session.way].end(session)
    if BRANCH in parts:
        checkout.delete(piece.checkout, piece.branch)
    register.remove(data, piece)


def _refuse_what_cant_go(session: Session, parts: Collection[str]) -> None:
    named = session.piece.named
    if WORKTREE in parts and SESSION not in parts:
        raise Refused(
            f"the session of {named} runs in its worktree, which can't go while the session stays:"
            " remove the session with it, or keep the worktree."
        )
    if BRANCH in parts and WORKTREE not in parts:
        raise Refused(
            f"the branch of {named} is the one that its worktree holds, which git deletes only once"
            " the worktree is gone: remove the worktree with it, or keep the branch."
        )
    if WORKTREE in parts and checkout.uncommitted(session.worktree):
        raise Refused(
            f"{session.worktree} holds changes not committed, which no merge or push holds: have"
            " the user commit, push, or discard them in the piece's session, or keep the worktree."
        )
