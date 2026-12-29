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
    data = data_folder(outside, "run watch with dog's data folder in it")
    met = Met()
    while True:
        watched = _watched(data)
        _look(watched, met)
        clock.pause_seconds(
            pace.pause_seconds(github.graphql_rate(), len(watched), clock.epoch_seconds())
        )


def _watched(data: str) -> list[_Watched]:
    return [
        _Watched(each.piece.repository, each.piece.branch, kind == register.MENDS)
        for kind in (register.SESSIONS, register.MENDS)
        for each in register.listed(data, kind)
    ]


def _look(watched: list[_Watched], met: Met) -> None:
    for each in watched:
        try:
            pull = github.newest_pull_of(each.repository, each.branch)
        except github.Unreached as unreached:
            _tell_at_once(met.unreached(str(unreached)))
            return
        _tell_at_once(met.reached() + met.news(each.repository, pull, each.is_a_mend))


def _tell_at_once(news: list[dict[str, Any]]) -> None:
    for each in news:
        sys.stdout.write(json.dumps(each) + "\n")
        sys.stdout.flush()
