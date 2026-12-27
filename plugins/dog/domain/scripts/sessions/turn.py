from __future__ import annotations

from typing import NamedTuple


class Shown(NamedTuple):
    in_turn: bool
    at_rest: bool
    state_changes: int = 0
