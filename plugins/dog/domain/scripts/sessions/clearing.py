"""What of an ended piece goes, and what counts as work that its end would lose, so that the piece
goes whole, with its mend, here and on GitHub, and no work is lost that the user didn't let go."""

from __future__ import annotations

import os
from typing import NamedTuple

import github
from fault import CantRun, Refused

from sessions import checkout, mend, register, ways
from sessions.register import KEPT, MENDS, SESSIONS, Piece, Place

_TO_END = (
    "nothing of the piece was removed, as only GitHub says what it would still hold of it: end it"
    " again once GitHub is reached"
)


class _Going(NamedTuple):
    branch: str
    place: Place | None

    @property
    def worktree(self) -> str | None:
        """None too where the user removed it by hand."""
        if self.place is None or not os.path.isdir(self.place.worktree):
            return None
        return self.place.worktree


def clear(data: str, piece: Piece, loss_confirmed: bool) -> None:
    repository, branch = piece.repository, piece.branch
    own = register.read(data, repository, branch, SESSIONS) or register.read(
        data, repository, branch, KEPT
    )
    mends_branch = mend.branch_of(branch)
    mends = register.read(data, repository, mends_branch, MENDS)
    # The mend first, as GitHub moves an open pull request into a merged branch that goes onto the
    # branch that the merge went into, where the mend's would stay open.
    going = [_Going(mends_branch, mends), _Going(branch, own)]
    checkout.fetch(piece.checkout, _TO_END)
    _refuse_a_branch_held_outside(piece, going)
    if not loss_confirmed:
        _refuse_loss(piece, going)
    for each in going:
        checkout.delete_on_github(piece.checkout, each.branch)
    if mends:
        mend.remove_worktree(mends, loss_confirmed)
    if own:
        ways.of(own).remove(own, loss_confirmed)
    for each in going:
        checkout.delete(piece.checkout, each.branch)
    register.remove(data, piece._replace(branch=mends_branch), MENDS)
    register.remove(data, piece, SESSIONS)
    register.remove(data, piece, KEPT)


def _refuse_a_branch_held_outside(piece: Piece, going: list[_Going]) -> None:
    for each in going:
        worktree = each.place.worktree if each.place else None
        folder = checkout.held_outside(piece.checkout, each.branch, worktree)
        if folder:
            raise Refused(
                f"{piece.named} isn't ended, and nothing of it was removed, as {folder}, which dog"
                f" didn't make, has the branch {each.branch} checked out, and git deletes no such"
                " branch: have the user switch that folder to another branch, then end the piece"
                " again."
            )


def _refuse_loss(piece: Piece, going: list[_Going]) -> None:
    lost = _lost(piece, going)
    if lost:
        raise Refused(
            f"{piece.named} isn't ended, and nothing of it was removed, as this work would be lost,"
            " which neither a pull request nor a branch that stays on GitHub holds:\n"
            + "".join(f"  {each}\n" for each in lost)
            + "Ask the user whether it may go. Once they confirm it, run the same session end with"
            " loss-confirmed after the checkout."
        )


def _lost(piece: Piece, going: list[_Going]) -> list[str]:
    tips = {
        each.branch: checkout.tips(piece.checkout, each.branch, each.worktree) for each in going
    }
    held = _pull_heads(piece, [branch for branch, found in tips.items() if found])
    lost = []
    for each in going:
        changes = checkout.uncommitted(each.worktree) if each.worktree else []
        if changes:
            lost.append(f"changes not committed in {each.worktree}: {', '.join(changes)}")
        commits = checkout.lost(piece.checkout, tips[each.branch], list(tips), held)
        if commits:
            lost.append(f"commits of {each.branch}: {', '.join(commits)}")
    return lost


def _pull_heads(piece: Piece, branches: list[str]) -> list[str]:
    try:
        pulls = [github.pull_of(piece.repository, branch) for branch in branches]
    except github.Unreached as unreached:
        raise CantRun(f"GitHub can't be reached, and {_TO_END}: {unreached}") from None
    return checkout.pull_heads(piece.checkout, [pull.number for pull in pulls if pull], _TO_END)
