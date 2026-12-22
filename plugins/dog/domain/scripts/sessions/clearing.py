"""Which of an ended piece's session, worktree, and branch leave this computer, its worktree as
well where a stop kept it with no session: all three once its pull request is merged, as the merge
holds all its work, and only those the user confirmed once it's closed without a merge or called
off, so that work that never reached GitHub stays the user's. What stays is no longer dog's, so
that no later step of dog acts on it."""

from __future__ import annotations

from collections.abc import Collection

from fault import Refused

from sessions import checkout, register, ways
from sessions.register import KEPT, SESSIONS, Piece, Place

SESSION = "session"
WORKTREE = "worktree"
BRANCH = "branch"
PARTS = (SESSION, WORKTREE, BRANCH)


def clear(data: str, piece: Piece, parts: Collection[str]) -> None:
    session = register.read(data, piece.repository, piece.branch, SESSIONS)
    place = session or register.read(data, piece.repository, piece.branch, KEPT)
    if place is not None:
        _refuse_what_cant_go(place, parts, session is not None)
        if WORKTREE in parts:
            ways.of(place).remove(place)
        elif SESSION in parts and session is not None:
            ways.of(session).end(session)
    if BRANCH in parts:
        checkout.delete(piece.checkout, piece.branch)
    register.remove(data, piece, SESSIONS)
    register.remove(data, piece, KEPT)


def _refuse_what_cant_go(place: Place, parts: Collection[str], running: bool) -> None:
    named = place.piece.named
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
    if WORKTREE in parts and checkout.uncommitted(place.worktree):
        raise Refused(
            f"{place.worktree} holds changes not committed, which no merge or push holds: have"
            " the user commit, push, or discard them in the piece's session, or keep the worktree."
        )
