"""What dog goes by to tell whether a piece's session is in a turn, whichever tool runs it."""

from __future__ import annotations

from typing import NamedTuple


class Shown(NamedTuple):
    in_turn: bool
    # Not merely out of a turn: a session at a question, or a stopped one, is neither.
    at_rest: bool
    # Of the session's state, by herdr's count, so that a turn too short for a look still shows.
    # Claude Code counts none.
    changes: int = 0
