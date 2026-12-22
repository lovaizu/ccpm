"""When a piece's session may end at /dog:dn: once a push since rn's stop, given as its user's
word, holds all that its worktree holds, so that the piece lies whole on GitHub for a pick-up on
any computer."""

from __future__ import annotations

from clock import Clock
from fault import Refused

from sessions import checkout, ways
from sessions.register import Place

_STOP = "/rn:dn"
# Long enough for rn's stop to write where the piece stands and push it, and for a turn that runs
# as the stop comes to end first, while /dog:dn still ends within minutes.
_LIMIT_SECONDS = 600.0
# Far below the limit, far above what a look at git costs.
_LOOK_SECONDS = 5.0


def leave_whole_on_github(session: Place, clock: Clock) -> None:
    piece = session.piece
    before = checkout.last_pushed(piece.checkout, piece.branch)
    deadline = clock.now() + _LIMIT_SECONDS
    stop_given = _give_stop(session, clock, deadline)
    while True:
        missing = _missing(session, before, stop_given)
        if missing is None:
            return
        if clock.now() >= deadline:
            raise Refused(
                f"{piece.named} isn't whole on GitHub ten minutes after rn's stop, as {missing}, so"
                " its session goes on: have the user see to it there, then stop it again."
            )
        clock.pause(_LOOK_SECONDS)


def _give_stop(session: Place, clock: Clock, deadline: float) -> bool:
    while True:
        try:
            return ways.of(session).say(session, _STOP)
        except Refused:
            if clock.now() >= deadline:
                raise
            clock.pause(_LOOK_SECONDS)


def _missing(session: Place, before: str | None, stop_given: bool) -> str | None:
    """What keeps the piece from lying whole on GitHub."""
    piece = session.piece
    unpushed = checkout.unpushed(session.worktree)
    if unpushed:
        return f"{session.worktree} holds {unpushed}"
    if stop_given and checkout.last_pushed(piece.checkout, piece.branch) == before:
        return "no push of its branch came since rn's stop"
    return None
