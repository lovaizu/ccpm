"""What the watch looks at and when it ends: the pull requests of the pieces that run on this
computer and of their mends, until it's stopped, so that dog's conversation takes each finding as it
comes."""

from __future__ import annotations

import json
import sys
from collections.abc import Sequence
from functools import partial
from typing import Any, NamedTuple, NoReturn, TextIO

import github
from clock import SYSTEM, Clock
from command_line import Outside, data_folder
from fault import Answer, answered
from sessions import register

from watch import pace
from watch.findings import Met

USAGE = "usage: watch pulls   (dog's data folder in CLAUDE_PLUGIN_DATA)\n"


class _Watched(NamedTuple):
    repository: str
    branch: str
    is_a_mend: bool


def main(argv: Sequence[str], _: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    if list(argv) != ["pulls"]:
        return 2, "", USAGE
    return answered("watch", partial(_watch, outside, clock))


def _watch(outside: Outside, clock: Clock) -> NoReturn:
    """Each look reads anew which pieces and mends lie here, so that a piece started or ended while
    the watch runs is watched or left from its next look."""
    data = data_folder(outside, "run watch with dog's data folder in it")
    met = Met()
    while True:
        watched = _watched(data)
        _look(watched, met)
        clock.pause(pace.pause_seconds(github.rate(), len(watched), clock.now()))


def _watched(data: str) -> list[_Watched]:
    return [
        _Watched(each.piece.repository, each.piece.branch, kind == register.MENDS)
        for kind in (register.SESSIONS, register.MENDS)
        for each in register.listed(data, kind)
    ]


def _look(watched: list[_Watched], met: Met) -> None:
    for each in watched:
        try:
            pull = github.pull_of(each.repository, each.branch)
        except github.Unreached as unreached:
            # Each other pull request of the look is out of reach too, so the next look tries again.
            _tell(met.unreached(str(unreached)))
            return
        _tell(met.reached() + met.news(each.repository, pull, each.is_a_mend))


def _tell(news: list[dict[str, Any]]) -> None:
    for each in news:
        # Flushed at once, as the watch runs until it's stopped and its output would otherwise wait.
        sys.stdout.write(json.dumps(each) + "\n")
        sys.stdout.flush()
