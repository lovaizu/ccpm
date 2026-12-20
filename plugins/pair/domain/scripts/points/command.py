"""What the points script takes and gives, in `noun verb` form like `ci` and `records`."""

from __future__ import annotations

import json
from collections.abc import Sequence
from typing import Callable, TextIO

from records.command import SYSTEM, Answer, Clock, Outside
from records.fault import Refused
from sessions import waiting

from points import store

USAGE = (
    "usage: points next [--again]\n"
    "       points open\n"
    "       points close <id>   (only a point that holds no piece)\n"
    "       points list\n"
    "Each takes pair's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"


def main(argv: Sequence[str], _: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    args = list(argv)
    run = _VERBS.get((args[0], len(args))) if args else None
    if run is None or (args[0] == "next" and args[1:] not in ([], ["--again"])):
        return 2, "", USAGE
    try:
        return run(args[1:], outside, clock)
    except Refused as refused:
        return 1, "", f"points: {refused}\n"


def _next(args: list[str], outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    waiting.put_away_points(data, int(clock.now() * 1e9))
    point = store.next_(data, args == ["--again"])
    return 0, _lines([point] if point else []), ""


def _open(_: list[str], outside: Outside, __: Clock) -> Answer:
    point = store.opened(_data(outside))
    return 0, _lines([point] if point else []), ""


def _list(_: list[str], outside: Outside, __: Clock) -> Answer:
    return 0, _lines(store.listing(_data(outside))), ""


def _close(args: list[str], outside: Outside, clock: Clock) -> Answer:
    store.close(_data(outside), args[0], None, int(clock.now() * 1e9))
    return 0, "", ""


def _lines(points: list[store.Point]) -> str:
    return "".join(json.dumps(each) + "\n" for each in points)


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run points with pair's data folder in it.")
    return data


_VERBS: dict[tuple[str, int], Callable[[list[str], Outside, Clock], Answer]] = {
    ("next", 1): _next,
    ("next", 2): _next,
    ("open", 1): _open,
    ("list", 1): _list,
    ("close", 2): _close,
}
