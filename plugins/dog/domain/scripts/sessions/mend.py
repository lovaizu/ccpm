"""A mend's worktree on this computer, made on the mend's branch where the user sees it, herdr's
where they have it, and removed with its branch once the mend is merged, or once all of an open
mend lies on GitHub at /dog:dn, so that a mend leaves nothing on the user's computers and an open
one goes on at the next start."""

from __future__ import annotations

from records.fault import Refused

from sessions import checkout, herdr, register
from sessions.register import MENDS, Piece, Session

# A worktree that no tool runs a session in, made by git alone.
_GIT = "git"


def make(data: str, mend: Piece, failing: str, own_worktree: str, in_herdr: bool) -> str:
    """`own_worktree` is where the sessions script makes it where the user has no herdr."""
    held = register.read(data, mend.repository, mend.branch, MENDS)
    if held:
        raise Refused(
            f"the mend {mend.named} has its worktree on this computer already, in"
            f" {held.worktree}: go on with it there."
        )
    checkout.check(mend.checkout, mend.repository)
    checkout.prepare_mend(mend.checkout, mend.repository, mend.branch, failing)
    if in_herdr:
        made = herdr.worktree(mend)
    else:
        checkout.add(mend.checkout, mend.branch, own_worktree)
        made = Session(mend, own_worktree, _GIT, {})
    register.write(data, made, MENDS)
    return made.worktree


def remove_merged(data: str, repository: str, branch: str) -> None:
    _remove(data, _made(data, repository, branch))


def stop_open(data: str, repository: str, branch: str) -> None:
    made = _made(data, repository, branch)
    unpushed = checkout.unpushed(made.worktree)
    if unpushed:
        raise Refused(
            f"the mend {made.piece.named} isn't whole on GitHub, as {made.worktree} holds"
            f" {unpushed}: stop it once its CI agent has pushed them to the mend's branch."
        )
    _remove(data, made)


def _made(data: str, repository: str, branch: str) -> Session:
    made = register.read(data, repository, branch, MENDS)
    if made is None:
        raise Refused(f"no worktree of the mend {repository} {branch} lies on this computer.")
    return made


def _remove(data: str, made: Session) -> None:
    if made.way == herdr.WAY:
        herdr.stop(made)
    else:
        checkout.remove(made.piece.checkout, made.worktree)
    checkout.delete(made.piece.checkout, made.piece.branch)
    register.remove(data, made.piece, MENDS)
