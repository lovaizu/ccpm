"""Which of an ended piece's session, worktree, and branch leave this computer, its worktree as
well where a stop kept it with no session: all three once its pull request is merged, as the merge
holds all its work, and only those the user confirmed once it's closed without a merge or called
off, so that work that never reached GitHub stays the user's. What stays is no longer dog's, so
that no later step of dog acts on it."""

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
    """Removes the worktree, with the session that runs in it."""


def clear(data: str, piece: Piece, parts: Collection[str], ways: Mapping[str, Way]) -> None:
    """`ways` by the name that a session's record keeps of the way that started it."""
    running = register.read(data, piece.repository, piece.branch)
    held = running or register.read(data, piece.repository, piece.branch, register.KEPT)
    if held is not None:
        _refuse_what_cant_go(held, parts, running is not None)
        if WORKTREE in parts:
            ways[held.way].stop(held)
        elif SESSION in parts and running is not None:
            ways[held.way].end(held)
    if BRANCH in parts:
        checkout.delete(piece.checkout, piece.branch)
    register.remove(data, piece)
    register.remove(data, piece, register.KEPT)


def _refuse_what_cant_go(held: Session, parts: Collection[str], running: bool) -> None:
    named = held.piece.named
    if running and WORKTREE in parts and SESSION not in parts:
        raise Refused(
            f"the session of {named} runs in its worktree, which can't go while the session stays:"
            " remove the session with it, or keep the worktree."
        )
    if BRANCH in parts and WORKTREE not in parts:
        raise Refused(
            f"the branch of {named} is the one that its worktree holds, which git deletes only once"
            " the worktree is gone: remove the worktree with it, or keep the branch."
        )
    if WORKTREE in parts and checkout.uncommitted(held.worktree):
        raise Refused(
            f"{held.worktree} holds changes not committed, which no merge or push holds: have"
            " the user commit, push, or discard them in the piece's session, or keep the worktree."
        )
