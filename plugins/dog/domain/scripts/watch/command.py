"""Decides what watch's `pulls` takes and gives: the repositories it watches until it's stopped,
and each look's news as one JSON line of its output, so that dog's conversation takes each as it
comes."""

from __future__ import annotations

import json
import re
import sys
import time
from collections.abc import Sequence
from typing import Any, Callable, NamedTuple, NoReturn, TextIO

from records.command import Outside
from records.fault import CantRun, Refused

from watch import github, pace
from watch.findings import Met

# TODO(rn@ccpm): only the pull requests of the pieces that run on this computer and of their mends,
# their merge or close, each time that GitHub can't be reached, and how each finding wakes dog's
# conversation, as dev/dog/architecture.md's S1 and S5 give them.
USAGE = "usage: watch pulls <owner>/<repository>...\n"
_REPOSITORY = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\Z")

Answer = tuple[int, str, str]


class Clock(NamedTuple):
    now: Callable[[], float]
    """Seconds since the epoch, as GitHub's rate limit gives its reset."""
    pause: Callable[[float], None]


_SYSTEM = Clock(time.time, time.sleep)


def main(argv: Sequence[str], _: TextIO, __: Outside, clock: Clock = _SYSTEM) -> Answer:
    if list(argv[:1]) != ["pulls"] or len(argv) < 2:
        return 2, "", USAGE
    try:
        _watch(list(argv[1:]), clock)
    except Refused as refused:
        return 1, "", f"watch: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"watch: {stopped}\n"


def _watch(repositories: list[str], clock: Clock) -> NoReturn:
    for repository in repositories:
        if not _REPOSITORY.match(repository):
            raise Refused(
                f"{repository} isn't a repository named as <owner>/<repository>: name it so, such"
                " as lovaizu/ccpm."
            )
    met = Met()
    _look(repositories, met, first=True)
    while True:
        clock.pause(pace.pause_seconds(github.rate(), len(repositories), clock.now()))
        _look(repositories, met, first=False)


def _look(repositories: list[str], met: Met, first: bool) -> None:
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
            _tell(news)


def _tell(news: dict[str, Any]) -> None:
    # Flushed at once, as the watch runs until it's stopped and its output would otherwise wait.
    sys.stdout.write(json.dumps(news) + "\n")
    sys.stdout.flush()
