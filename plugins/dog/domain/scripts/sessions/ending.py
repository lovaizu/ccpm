"""When a piece's session may end at /dog:dn: once the turn that took rn's stop, given as its user's
word, has ended and GitHub holds all that its worktree holds, so that the piece lies whole on GitHub
for a pick-up on any computer."""

from __future__ import annotations

from clock import Clock
from fault import Refused

from sessions import checkout, ways
from sessions.register import Place
from sessions.turn import Shown

_STOP = "/rn:dn"
# Long enough for rn's stop to write where the piece stands and push it, and for a turn that runs
# as the stop comes to end first, while /dog:dn still ends within minutes.
_LIMIT_SECONDS = 600.0
# Far below the limit, far above what a look at the session and at git costs.
_LOOK_SECONDS = 5.0
# Below the shortest turn, as Claude Code shows a turn only while it runs.
_LOOK_FOR_TURN_SECONDS = 0.25


def leave_whole_on_github(session: Place, clock: Clock) -> None:
    way = ways.of(session)
    deadline = clock.now() + _LIMIT_SECONDS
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
        if clock.now() >= deadline:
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
        if clock.now() >= deadline:
            raise Refused(
                f"the session of {session.piece.named} is still in a turn after ten minutes, so it"
                " didn't get rn's stop: stop it again once the turn ends."
            )
        clock.pause(_LOOK_SECONDS)


def _began(before: Shown | None, now: Shown | None) -> bool:
    # A session that the user deleted has no turn left to wait for.
    return before is None or now is None or now.in_turn or now.changes > before.changes


def _missing(session: Place, stopped: bool) -> str | None:
    """What keeps the session from its end."""
    if not stopped:
        return "rn's stop hasn't ended there"
    unpushed = checkout.unpushed(session.worktree)
    return f"{session.worktree} holds {unpushed}" if unpushed else None
