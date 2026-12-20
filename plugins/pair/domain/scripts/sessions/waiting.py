"""Whether a notice or a point still waits on the user, which it doesn't once its piece's work
ended or its piece's session moved on past it, and the putting away of those that don't, so that
a question a piece asked while the user was away is kept and no old one comes with it."""

from __future__ import annotations

import os

from ci import github
from points import store
from records import clone, name
from records import piece as records_piece
from records.fault import CantRun

from sessions import becoming, last_turn, ledger

_NO_RECORD = (
    "Its piece's work ended: the records hold no piece under way for {repository} {branch}."
)
_PULL_ENDED = "Its piece's work ended: the pull request of {branch} is merged or closed."
_MOVED_ON = "Its piece's session moved on past it: a later turn of the session came."


def put_away_notices(data: str, now_ns: int) -> None:
    ended: dict[tuple[str, str], str | None] = {}
    for notice in ledger.kept(data):
        piece = becoming.piece_of(data, notice)
        if piece is None:
            continue
        key = (piece["repository"], piece["branch"])
        if key not in ended:
            ended[key] = _work_ended(data, *key)
        moved_on = "turn" in notice and _moved_on(data, notice["id"], key)
        reason = ended[key] or (_MOVED_ON if moved_on else None)
        if reason:
            ledger.settle(data, notice["id"], reason, now_ns)


def put_away_points(data: str, now_ns: int) -> None:
    ended: dict[tuple[str, str], str | None] = {}
    for point in store.listing(data):
        if point["piece"] is None:
            continue
        key = (point["piece"]["repository"], point["piece"]["branch"])
        if key not in ended:
            ended[key] = _work_ended(data, *key)
        if ended[key] or _moved_on(data, point["id"], key):
            store.put_away(data, point["id"], now_ns)


def _moved_on(data: str, item_id: str, key: tuple[str, str]) -> bool:
    last = last_turn.at(data, *key)
    return last is not None and last > int(item_id.split("-")[0])


def _work_ended(data: str, repository: str, branch: str) -> str | None:
    if _holds_no_piece(data, repository, branch):
        return _NO_RECORD.format(repository=repository, branch=branch)
    if _pull_ended(repository, branch):
        return _PULL_ENDED.format(branch=branch)
    return None


def _holds_no_piece(data: str, repository: str, branch: str) -> bool:
    """False where the records can't be read, as a question shown again costs less than one lost."""
    private = name.of(data)
    folder = clone.folder_of(data, private) if private else None
    if folder is None or not os.path.isdir(folder):
        return False
    try:
        held = records_piece.under_way(folder)
    except CantRun:
        return False
    return not any(each.repository == repository and each.branch == branch for each in held)


def _pull_ended(repository: str, branch: str) -> bool:
    try:
        return github.pull_ended(repository, branch)
    except (github.Unreached, OSError, ValueError, KeyError):
        return False
