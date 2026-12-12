"""Decides what ci's `pulls watch` takes and gives: the repositories it watches until it's stopped,
and each look's news handed to the sessions script as a notice, so that pair's conversation waits
on one stream of notices."""

from __future__ import annotations

import re
import time
from collections.abc import Sequence
from typing import Callable, NamedTuple, NoReturn, TextIO

from records.command import Outside
from records.fault import CantRun, Refused
from sessions import notice

from ci import github, pace
from ci.findings import Met

USAGE = (
    "usage: ci pulls watch <owner>/<repository>...\n"
    "It takes pair's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_REPOSITORY = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\Z")

Answer = tuple[int, str, str]


class Clock(NamedTuple):
    now: Callable[[], float]
    """Seconds since the epoch, as GitHub's rate limit gives its reset."""
    pause: Callable[[float], None]


_SYSTEM = Clock(time.time, time.sleep)


def main(argv: Sequence[str], _: TextIO, outside: Outside, clock: Clock = _SYSTEM) -> Answer:
    if list(argv[:2]) != ["pulls", "watch"] or len(argv) < 3:
        return 2, "", USAGE
    try:
        _watch(list(argv[2:]), outside, clock)
    except Refused as refused:
        return 1, "", f"ci: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"ci: {stopped}\n"


def _watch(repositories: list[str], outside: Outside, clock: Clock) -> NoReturn:
    for repository in repositories:
        if not _REPOSITORY.match(repository):
            raise Refused(
                f"{repository} isn't a repository named as <owner>/<repository>: name it so, such"
                " as lovaizu/ccpm."
            )
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run ci with pair's data folder in it.")
    met = Met()
    _look(data, repositories, met, first=True)
    while True:
        clock.pause(pace.pause_seconds(github.rate(), len(repositories), clock.now()))
        _look(data, repositories, met, first=False)


def _look(data: str, repositories: list[str], met: Met, first: bool) -> None:
    for repository in repositories:
        try:
            pulls = github.pulls(repository)
        except github.Unreached as unreached:
            # A first look that gh can't make most likely names a repository wrong, which whoever
            # started the watch can mend. A later one met GitHub out of reach for a while, so the
            # next look makes it again.
            if first:
                raise CantRun(
                    f"gh can't list the open pull requests of {repository}: {unreached}. Name each"
                    " repository as GitHub does, and start the watch again once gh reaches GitHub."
                ) from unreached
            continue
        for news in met.news(repository, pulls):
            notice.keep(data, news)
