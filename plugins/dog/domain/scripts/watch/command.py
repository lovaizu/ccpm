"""Decides what watch's `pulls` takes and gives: the pull requests of the pieces that run on this
computer and of their mends, looked at until it's stopped, and each finding as one JSON line of its
output, so that dog's conversation takes each as it comes."""

from __future__ import annotations

import json
import sys
from collections.abc import Sequence
from typing import Any, NamedTuple, NoReturn, TextIO

from clock import SYSTEM, Clock
from records.command import Answer, Outside
from records.fault import Refused
from sessions import register

from watch import github, pace
from watch.findings import Met

USAGE = "usage: watch pulls   (dog's data folder in CLAUDE_PLUGIN_DATA)\n"
_DATA = "CLAUDE_PLUGIN_DATA"


class _Watched(NamedTuple):
    repository: str
    branch: str
    is_a_mend: bool


def main(argv: Sequence[str], _: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    if list(argv) != ["pulls"]:
        return 2, "", USAGE
    try:
        _watch(_data(outside), clock)
    except Refused as refused:
        return 1, "", f"watch: {refused}\n"


def _watch(data: str, clock: Clock) -> NoReturn:
    """Each look reads anew which pieces and mends lie here, so that a piece started or ended while
    the watch runs is watched or left from its next look."""
    met = Met()
    while True:
        watched = _watched(data)
        _look(watched, met)
        clock.pause(pace.pause_seconds(github.rate(), len(watched), clock.now()))


def _watched(data: str) -> list[_Watched]:
    return [
        _Watched(each.piece.repository, each.piece.branch, kept == register.MENDS)
        for kept in (register.FOLDER, register.MENDS)
        for each in register.listed(data, kept)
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


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run watch with dog's data folder in it.")
    return data
