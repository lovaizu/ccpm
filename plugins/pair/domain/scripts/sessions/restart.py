"""How a piece's session whose context runs large starts anew at a pause: rn's stop, a clear of its
context once that stop's turn has ended, then rn's start once the clear is made known, with no
other word between them, so that it goes on from where rn kept it and no turn is cut short."""

from __future__ import annotations

import time
from typing import Any, Callable

from records.fault import CantRun, Refused

from sessions import glance, notice
from sessions.register import Session

STOP, CLEAR, START = "/rn:dn", "/clear", "/rn:up"
# How often the restart looks for the next notice, and whether the session's turn has ended: far
# below the length of a turn, far above what a look costs.
_LOOK_SECONDS = 0.2

Say = Callable[[Session, str], None]


class Told(CantRun):
    """A restart that a trouble of the session's stopped, of which pair has heard already."""


class _Troubled(Exception):
    def __init__(self, told: dict[str, Any]) -> None:
        super().__init__(told["trouble"])
        self.told = told


def restart(data: str, session: Session, say: Say, now_ns: int) -> None:
    piece = session.piece
    glance.stage_to(data, piece.repository, piece.branch, "restarting", now_ns)
    try:
        with notice.held_for_restart(data, piece.repository, piece.branch) as take:
            _give(say, session, STOP)
            _wait_for(take, notice.waits)
            _give(say, session, CLEAR)
            _wait_for(take, _cleared)
    except _Troubled as troubled:
        # Outside the restart, so that pair hears what stopped the piece, as at any turn.
        glance.stage_to(data, piece.repository, piece.branch, "stopped", now_ns)
        notice.keep_of_session(data, troubled.told, now_ns)
        raise Told(f"the session of {piece.named} didn't start anew: {troubled}") from None
    _give(say, session, START)


def _give(say: Say, session: Session, word: str) -> None:
    # Claude Code runs the notice hook at a turn's end before the turn has ended, and a background
    # session refuses a word until it has.
    while True:
        try:
            say(session, word)
            return
        except Refused:
            time.sleep(_LOOK_SECONDS)


def _wait_for(take: Callable[[], notice.Taken], awaited: Callable[[dict[str, Any]], bool]) -> None:
    while True:
        for told in take():
            if "trouble" in told:
                raise _Troubled(told)
            if awaited(told):
                return
        time.sleep(_LOOK_SECONDS)


def _cleared(told: dict[str, Any]) -> bool:
    return told["turn"] == "clear"
