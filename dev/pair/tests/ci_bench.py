"""How the cases of ci's `pulls watch` stand in for GitHub and the computer: gh as the double of
outside_double.py, pair's data folder, and a clock whose pauses give the next look's answers."""

from __future__ import annotations

import io
import os
from typing import Any

import pytest
from ci.command import Clock, main
from outside_double import Double
from records.command import Outside
from sessions import ledger

CCPM = "lovaizu/ccpm"
# The reset of GitHub's GraphQL limit in the record of `gh api rate_limit`.
RESET = 1797087113.0
FIVE_MINUTES = 300.0

FAILING_250 = {
    "repository": CCPM,
    "branch": "237-spot-types",
    "pull": 250,
    "into": "main",
    "commit": "1746874264660d1c6721d2071b33d9c542034475",
    "ci": "failed",
    "checks": ["dist", "tests"],
}


def _kept(data: str) -> list[dict[str, Any]]:
    """What the watch kept, as the ledger hands it, less the ids that the ledger gives."""
    return [
        {key: value for key, value in each.items() if key != "id"} for each in ledger.hand(data)
    ]


class Enough(Exception):
    """Ends a watch, which runs until it's stopped, once the case's looks are made."""


class Looks:
    """The clock of a case: each pause gives gh's answers of the next look, and the pause after the
    last look ends the watch."""

    def __init__(self, double: Double, now: float, later: list[dict[str, str]]) -> None:
        self.double = double
        self.fixed = now
        self.later = later
        self.paused: list[float] = []

    def clock(self) -> Clock:
        return Clock(lambda: self.fixed, self._pause)

    def _pause(self, seconds: float) -> None:
        self.paused.append(seconds)
        if not self.later:
            raise Enough
        for call, recorded in self.later.pop(0).items():
            self.double.answer(call, recorded)


class Bench:
    def __init__(self, folder: str) -> None:
        self.data = os.path.join(folder, "data", "pair-ccpm")
        self.double = Double(os.path.join(folder, "double"))

    def environ(self) -> dict[str, str]:
        return {"CLAUDE_PLUGIN_DATA": self.data}


def watch(
    bench: Bench,
    *repositories: str,
    first: dict[str, str] | None = None,
    later: list[dict[str, str]] | None = None,
    now: float = RESET - 3600,
) -> Looks:
    """`ci pulls watch` as pair's conversation runs it, through each look that the case gives."""
    for call, recorded in (first or {}).items():
        bench.double.answer(call, recorded)
    looks = Looks(bench.double, now, list(later or []))
    with pytest.raises(Enough):
        ran(bench.environ(), ["pulls", "watch", *repositories], looks.clock())
    return looks


def ran(environ: dict[str, str], argv: list[str], clock: Clock) -> tuple[int, str, str]:
    return main(argv, io.StringIO(""), Outside(environ, "desktop.local", ""), clock)


def stopped(environ: dict[str, str], *argv: str) -> tuple[int, str, str]:
    return ran(environ, list(argv), Clock(lambda: RESET, never))


def never(_: float) -> None:
    raise AssertionError("the watch paused, where it should have stopped")


def test_a_first_look_keeps_a_notice_of_each_failing_pull_request(bench: Bench):
    """Given lovaizu/ccpm, whose open #250 failed its checks dist and tests, and whose other open
    pull requests pass or run
    When pair starts the watch of lovaizu/ccpm, and it makes its first look
    Then pair's notices hold #250's failure alone, with its branch, its commit, and the checks that
    failed"""
    watch(bench, CCPM)
    assert _kept(bench.data) == [FAILING_250]


def test_a_failure_met_at_a_look_keeps_no_notice_at_the_next(bench: Bench):
    """Given a watch of lovaizu/ccpm that met #250 failing at its first look
    When its next look finds #250 failing on the same commit
    Then pair's notices hold #250's failure once"""
    watch(bench, CCPM, later=[{"gh pr list": "pr list"}])
    assert _kept(bench.data) == [FAILING_250]


def test_a_failure_on_a_commit_pushed_since_keeps_a_notice_again(bench: Bench):
    """Given a watch of lovaizu/ccpm that met #250 failing on its commit a1ae869f
    When its next look finds #250 failing on the commit pushed since, 1746874
    Then pair's notices hold #250's failure on each commit, in that order"""
    watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, #250 at its commit before"},
        later=[{"gh pr list": "pr list"}],
    )
    before = {**FAILING_250, "commit": "a1ae869f2026a4f1d21e141b40e2163f0d6a81c2"}
    assert _kept(bench.data) == [before, FAILING_250]


def kept(data: str) -> list[dict[str, Any]]:
    """What the watch kept, as the ledger hands it, less the ids that the ledger gives."""
    return [
        {key: value for key, value in each.items() if key != "id"} for each in ledger.hand(data)
    ]
