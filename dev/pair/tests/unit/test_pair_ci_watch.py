"""The cases of ci/command.py, each with its Given, When, and Then."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from ci.command import Clock
from ci_bench import FAILING_250, FIVE_MINUTES, RESET, Bench, Enough, Looks, ran
from sessions import ledger


def test_pulls_watch_a_repository_whose_first_look_finds_one(bench: Bench) -> None:
    r"""Given a repository whose first look finds one failing pull request, and a clock that records
        its pauses.
    When pulls watch runs until the clock's second pause ends it.
    Then the ledger holds one notice with its id and the repository, branch, pull, into, commit, ci
        "failed", and checks, locks/watch.pid held this process's id while it ran, and the next look
        took the pause that pace asks for.
    """
    held: list[str] = []
    looks = Looks(bench.double, RESET - 3600, [])

    def pause(seconds: float) -> None:
        held.append((Path(bench.data) / "locks" / "watch.pid").read_text())
        looks.clock().pause(seconds)

    with pytest.raises(Enough):
        ran(bench.environ(), ["pulls", "watch", "lovaizu/ccpm"], Clock(looks.clock().now, pause))
    [found] = ledger.hand(bench.data)
    assert found == {"id": found["id"], **FAILING_250}
    assert held == [str(os.getpid())]
    assert looks.paused == [FIVE_MINUTES]
    assert not (Path(bench.data) / "locks" / "watch.pid").exists()
