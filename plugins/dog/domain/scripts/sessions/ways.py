from __future__ import annotations

from typing import Protocol

from clock import Clock
from command_line import Outside

from sessions import background, herdr
from sessions.launch import Launch
from sessions.register import Piece, Place
from sessions.turn import Shown


class Way(Protocol):
    def made(self, piece: Piece, data: str, /) -> Place: ...

    def opened(self, piece: Piece, worktree: str, /) -> Place: ...

    def start(self, launch: Launch, /) -> Place: ...

    def shown(self, session: Place, /) -> Shown | None: ...

    def say(
        self, session: Place, word: str, clock: Clock, deadline_epoch_seconds: float, /
    ) -> None: ...

    def end(self, session: Place, /) -> None: ...

    def remove(self, place: Place, loss_confirmed: bool, /) -> None: ...


_WAYS: dict[str, Way] = {herdr.WAY: herdr, background.WAY: background}


def in_herdr(outside: Outside) -> bool:
    return outside.environ.get("HERDR_ENV") == "1"


def here(outside: Outside) -> Way:
    return herdr if in_herdr(outside) else background


def of(place: Place) -> Way:
    return _WAYS[place.way]
