"""A mend's worktree on this computer, made on a branch cut from the failing branch where the user
sees it, herdr's where they have it, and removed with its branch once the mend is merged, so that
a mend leaves nothing on the user's computers."""

from __future__ import annotations

from records.fault import Refused

from sessions import checkout, herdr
from sessions.register import MENDS, Piece, Session, read, remove, write

# A worktree that no tool runs a session in, made by git alone.
_GIT = "git"


def make(data: str, mend: Piece, failing: str, own_worktree: str, in_herdr: bool) -> str:
    """`own_worktree` is where the sessions script makes it where the user has no herdr."""
    held = read(data, mend.repository, mend.branch, MENDS)
    if held:
        raise Refused(
            f"the mend {_named(mend)} has its worktree on this computer already, in"
            f" {held.worktree}: go on with it there."
        )
    checkout.check(mend.checkout, mend.repository)
    checkout.cut(mend.checkout, mend.repository, mend.branch, failing)
    if in_herdr:
        made = herdr.worktree(mend)
    else:
        checkout.add(mend.checkout, mend.branch, own_worktree)
        made = Session(mend, own_worktree, _GIT, {})
    write(data, made, MENDS)
    return made.worktree


def remove_merged(data: str, repository: str, branch: str) -> None:
    made = read(data, repository, branch, MENDS)
    if made is None:
        raise Refused(f"no worktree of the mend {repository} {branch} lies on this computer.")
    if made.way == herdr.WAY:
        herdr.stop(made)
    else:
        checkout.remove(made.piece.checkout, made.worktree)
    checkout.delete(made.piece.checkout, branch)
    remove(data, made.piece, MENDS)


def _named(mend: Piece) -> str:
    return f"{mend.repository} {mend.branch}"
