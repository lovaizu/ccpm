"""The unit cases of ci's `pulls watch`, by which pair hears of each new CI failure of an open pull
request, and of each mend that CI passed, with no model and within GitHub's rate limit."""

from __future__ import annotations

import io
import os
from typing import Any

import pytest
from ci.command import USAGE, Clock, main
from outside_double import FOLDER, Double
from records.command import Outside
from sessions import notice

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


class _Enough(Exception):
    """Ends a watch, which runs until it's stopped, once the case's looks are made."""


class _Looks:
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
            raise _Enough
        for call, recorded in self.later.pop(0).items():
            self.double.answer(call, recorded)


class _Bench:
    def __init__(self, folder: str) -> None:
        self.data = os.path.join(folder, "data", "pair-ccpm")
        self.double = Double(os.path.join(folder, "double"))

    def environ(self) -> dict[str, str]:
        return {"CLAUDE_PLUGIN_DATA": self.data}


@pytest.fixture
def bench(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> _Bench:
    made = _Bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    return made


def _watch(
    bench: _Bench,
    *repositories: str,
    first: dict[str, str] | None = None,
    later: list[dict[str, str]] | None = None,
    now: float = RESET - 3600,
) -> _Looks:
    """`ci pulls watch` as pair's conversation runs it, through each look that the case gives."""
    for call, recorded in (first or {}).items():
        bench.double.answer(call, recorded)
    looks = _Looks(bench.double, now, list(later or []))
    with pytest.raises(_Enough):
        _ran(bench.environ(), ["pulls", "watch", *repositories], looks.clock())
    return looks


def _ran(environ: dict[str, str], argv: list[str], clock: Clock) -> tuple[int, str, str]:
    return main(argv, io.StringIO(""), Outside(environ, "desktop.local", ""), clock)


def _stopped(environ: dict[str, str], *argv: str) -> tuple[int, str, str]:
    return _ran(environ, list(argv), Clock(lambda: RESET, _never))


def _never(_: float) -> None:
    raise AssertionError("the watch paused, where it should have stopped")


def test_a_first_look_keeps_a_notice_of_each_failing_pull_request(bench: _Bench):
    """Given lovaizu/ccpm, whose open #250 failed its checks dist and tests, and whose other open
    pull requests pass or run
    When pair starts the watch of lovaizu/ccpm, and it makes its first look
    Then pair's notices hold #250's failure alone, with its branch, its commit, and the checks that
    failed"""
    _watch(bench, CCPM)
    assert notice.take(bench.data) == [FAILING_250]


def test_a_failure_met_at_a_look_keeps_no_notice_at_the_next(bench: _Bench):
    """Given a watch of lovaizu/ccpm that met #250 failing at its first look
    When its next look finds #250 failing on the same commit
    Then pair's notices hold #250's failure once"""
    _watch(bench, CCPM, later=[{"gh pr list": "pr list"}])
    assert notice.take(bench.data) == [FAILING_250]


def test_a_failure_on_a_commit_pushed_since_keeps_a_notice_again(bench: _Bench):
    """Given a watch of lovaizu/ccpm that met #250 failing on its commit a1ae869f
    When its next look finds #250 failing on the commit pushed since, 1746874
    Then pair's notices hold #250's failure on each commit, in that order"""
    _watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, #250 at its commit before"},
        later=[{"gh pr list": "pr list"}],
    )
    before = {**FAILING_250, "commit": "a1ae869f2026a4f1d21e141b40e2163f0d6a81c2"}
    assert notice.take(bench.data) == [before, FAILING_250]


def test_a_repository_with_no_open_pull_request_keeps_no_notice(bench: _Bench):
    """Given lovaizu/repofiles, with no pull request open
    When the watch of it makes its first look
    Then pair's notices hold nothing"""
    _watch(bench, "lovaizu/repofiles", first={"gh pr list": "pr list, none open"})
    assert notice.take(bench.data) == []


def test_each_repository_named_is_looked_at(bench: _Bench):
    """Given two repositories, each with #250 failing as lovaizu/ccpm's
    When pair starts the watch of both, and it makes its first look
    Then pair's notices hold #250's failure of each repository, in the order named"""
    _watch(bench, CCPM, "lovaizu/shop")
    assert notice.take(bench.data) == [FAILING_250, {**FAILING_250, "repository": "lovaizu/shop"}]


def test_a_mend_keeps_a_notice_once_ci_passed_on_it(bench: _Bench):
    """Given lovaizu/ccpm's open #251, a mend into #232's branch, with no check yet, beside #231
    into main, whose checks all passed
    When the watch's next look finds #251's Tests running, the look after finds every check of
    #251 passed, and the last finds the same
    Then pair's notices hold #250's failure, then #251's pass once, and nothing of #231"""
    _watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, with mend #251 before its checks"},
        later=[
            {"gh pr list": "pr list, with mend #251 running"},
            {"gh pr list": "pr list, with mend #251 passed"},
            {"gh pr list": "pr list, with mend #251 passed"},
        ],
    )
    assert notice.take(bench.data) == [
        FAILING_250,
        {
            "repository": CCPM,
            "branch": "e2e-traces-on-failure",
            "pull": 251,
            "into": "227-solid-2-ways",
            "commit": "554c6201ec2ead6abb307ecb78b53461ea21a7b0",
            "ci": "passed",
        },
    ]


def test_the_watch_looks_again_in_five_minutes_while_much_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with 4938 of 5000 left, an hour before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses five minutes before its next"""
    looks = _watch(bench, CCPM)
    assert looks.paused == [FIVE_MINUTES]


def test_the_watch_widens_its_pause_where_little_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with 30 left, 30 minutes before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses 10 minutes, so that its looks till the reset take a tenth of what's left"""
    looks = _watch(
        bench, CCPM, first={"gh api rate_limit": "api rate_limit, little left"}, now=RESET - 1800
    )
    assert looks.paused == [600.0]


def test_the_watch_pauses_till_the_reset_where_none_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with none left, 20 minutes before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses till the reset"""
    looks = _watch(
        bench, CCPM, first={"gh api rate_limit": "api rate_limit, none left"}, now=RESET - 1200
    )
    assert looks.paused == [1200.0]


def test_the_watch_looks_again_in_five_minutes_where_gh_cant_tell_the_limit(bench: _Bench):
    """Given gh that can't reach GitHub to tell the limit left
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses five minutes before its next"""
    looks = _watch(bench, CCPM, first={"gh api rate_limit": "api rate_limit, offline"})
    assert looks.paused == [FIVE_MINUTES]


def test_a_later_look_that_gh_cant_make_is_made_again_after_the_pause(bench: _Bench):
    """Given a watch of lovaizu/ccpm whose first look found no pull request open
    When its next look can't reach GitHub, and the look after finds #250 failing
    Then the watch pauses five minutes after each look, and pair's notices hold #250's failure"""
    looks = _watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, none open"},
        later=[{"gh pr list": "pr list, offline"}, {"gh pr list": "pr list"}],
    )
    assert (looks.paused, notice.take(bench.data)) == ([FIVE_MINUTES] * 3, [FAILING_250])


def test_a_first_look_that_gh_cant_make_stops_the_watch_with_ghs_words(bench: _Bench):
    """Given lovaizu/nonexistent-xyz, which isn't on GitHub
    When pair starts the watch of it
    Then the watch exits 2 at once with gh's words and how to mend the start, keeping no
    notice"""
    bench.double.answer("gh pr list", "pr list, no such repository")
    said = (
        "ci: gh can't list the open pull requests of lovaizu/nonexistent-xyz: GraphQL: Could not"
        " resolve to a Repository with the name 'lovaizu/nonexistent-xyz'. (repository). Name"
        " each repository as GitHub does, and start the watch again once gh reaches GitHub.\n"
    )
    assert _stopped(bench.environ(), "pulls", "watch", "lovaizu/nonexistent-xyz") == (2, "", said)
    assert notice.take(bench.data) == []


def test_a_repository_not_named_as_owner_and_name_is_refused(bench: _Bench):
    """Given a repository named as ccpm alone
    When pair starts the watch of lovaizu/ccpm and ccpm
    Then the watch exits 1 naming the word and the form it takes, having asked gh nothing"""
    said = (
        "ci: ccpm isn't a repository named as <owner>/<repository>: name it so, such as"
        " lovaizu/ccpm.\n"
    )
    assert _stopped(bench.environ(), "pulls", "watch", CCPM, "ccpm") == (1, "", said)
    assert bench.double.calls() == []


def test_a_watch_without_pairs_data_folder_is_refused(bench: _Bench):
    """Given no data folder of pair's in CLAUDE_PLUGIN_DATA
    When the watch of lovaizu/ccpm starts
    Then it exits 1 saying how to give the folder, having asked gh nothing"""
    assert _stopped({}, "pulls", "watch", CCPM) == (
        1,
        "",
        "ci: CLAUDE_PLUGIN_DATA isn't set: run ci with pair's data folder in it.\n",
    )
    assert bench.double.calls() == []


def test_a_watch_of_no_repository_gives_the_usage(bench: _Bench):
    """Given no repository named
    When pair starts the watch
    Then it exits 2 with the usage"""
    assert _stopped(bench.environ(), "pulls", "watch") == (2, "", USAGE)
