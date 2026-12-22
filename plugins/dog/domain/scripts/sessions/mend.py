"""How long a mend's worktree stays on this computer: until the mend is merged, or all of an open
one lies on GitHub at /dog:dn, so that a mend leaves nothing on the user's computers and an open
one goes on at the next start."""

from __future__ import annotations

from fault import Refused

from sessions import checkout, herdr, register
from sessions.register import MENDS, Piece, Place

# A worktree that no tool runs a session in, made by git alone.
_GIT = "git"


def make(data: str, mend: Piece, failing: str, in_herdr: bool) -> str:
    held = register.read(data, mend.repository, mend.branch, MENDS)
    if held:
        raise Refused(
            f"the mend {mend.named} has its worktree on this computer already, in"
            f" {held.worktree}: go on with it there."
        )
    checkout.check(mend.checkout, mend.repository)
    checkout.bring_up_mend(mend.checkout, mend.repository, mend.branch, failing)
    made = herdr.made(mend, data) if in_herdr else _made_by_git(data, mend)
    register.write(data, made, MENDS)
    return made.worktree


def remove_merged(data: str, repository: str, branch: str) -> None:
    _remove(data, _lying_here(data, repository, branch))


def stop_open(data: str, repository: str, branch: str) -> None:
    place = _lying_here(data, repository, branch)
    unpushed = checkout.unpushed(place.worktree)
    if unpushed:
        raise Refused(
            f"the mend {place.piece.named} isn't whole on GitHub, as {place.worktree} holds"
            f" {unpushed}: stop it once its CI agent has pushed them to the mend's branch."
        )
    _remove(data, place)


def _made_by_git(data: str, mend: Piece) -> Place:
    worktree = checkout.own_worktree(data, mend)
    checkout.add(mend.checkout, mend.branch, worktree)
    return Place(mend, worktree, _GIT, {})


def _lying_here(data: str, repository: str, branch: str) -> Place:
    place = register.read(data, repository, branch, MENDS)
    if place is None:
        raise Refused(f"no worktree of the mend {repository} {branch} lies on this computer.")
    return place


def _remove(data: str, place: Place) -> None:
    mend = place.piece
    if place.way == herdr.WAY:
        herdr.remove(place)
    else:
        checkout.remove(mend.checkout, place.worktree)
    checkout.delete(mend.checkout, mend.branch)
    register.remove(data, mend, MENDS)
