from __future__ import annotations

from clock import Clock
from fault import Refused

from sessions import checkout, ways
from sessions.register import Place
from sessions.turn import Shown

_STOP = "/rn:dn"
_LIMIT_SECONDS = 600.0
_LOOK_SECONDS = 5.0
_LOOK_FOR_TURN_SECONDS = 0.25


def leave_whole_on_github(session: Place, clock: Clock) -> None:
    way = ways.of(session)
    deadline = clock.epoch_seconds() + _LIMIT_SECONDS
    before = _out_of_turn(session, clock, deadline)
    if before:
        way.say(session, _STOP, clock, deadline)
    began = False
    while True:
        now = way.shown(session)
        began = began or _began(before, now)
        missing = _missing(session, began and (now is None or now.at_rest))
        if missing is None:
            return
        if clock.epoch_seconds() >= deadline:
            raise Refused(
                f"{session.piece.named} isn't stopped, as {missing} after ten minutes: have the"
                " user see to it there, then stop it again."
            )
        clock.pause(_LOOK_SECONDS if began else _LOOK_FOR_TURN_SECONDS)


def _out_of_turn(session: Place, clock: Clock, deadline: float) -> Shown | None:
    while True:
        shown = ways.of(session).shown(session)
        if shown is None or not shown.in_turn:
            return shown
        if clock.epoch_seconds() >= deadline:
            raise Refused(
                f"the session of {session.piece.named} is still in a turn after ten minutes, so it"
                " didn't get rn's stop: stop it again once the turn ends."
            )
        clock.pause(_LOOK_SECONDS)


def _began(before: Shown | None, now: Shown | None) -> bool:
    return before is None or now is None or now.in_turn or now.state_changes > before.state_changes


def _missing(session: Place, stopped: bool) -> str | None:
    if not stopped:
        return "rn's stop hasn't ended there"
    unpushed = checkout.unpushed(session.worktree)
    return f"{session.worktree} holds {unpushed}" if unpushed else None
