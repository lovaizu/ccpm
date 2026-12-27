from __future__ import annotations

import io
import json
import os
import select
import subprocess
import sys
from typing import Any, Callable

import pytest
from clock import Clock
from command_line import Outside
from dog_files import SCRIPTS
from outside_double import FOLDER, Double
from sessions import register
from sessions.register import Piece, Place
from watch.command import USAGE, main

CCPM = "lovaizu/ccpm"
PIECE = "237-spot-types"
MEND = "e2e-traces-on-failure"
RESET = 1797087113.0
FIVE_MINUTES = 300.0

FAILING_250 = {
    "repository": CCPM,
    "branch": PIECE,
    "pull": 250,
    "into": "main",
    "commit": "1746874264660d1c6721d2071b33d9c542034475",
    "ci": "failed",
    "checks": ["dist", "tests"],
}
OFFLINE = (
    'Post "https://api.github.com/graphql": proxyconnect tcp: dial tcp 127.0.0.1:9: connect:'
    " connection refused"
)


class _Enough(Exception):
    pass


class _Looks:
    def __init__(self, now: float, later: list[Callable[[], None]]) -> None:
        self.fixed = now
        self.later = later
        self.paused: list[float] = []

    def clock(self) -> Clock:
        return Clock(lambda: self.fixed, self._pause)

    def _pause(self, seconds: float) -> None:
        self.paused.append(seconds)
        if not self.later:
            raise _Enough
        self.later.pop(0)()


class _Bench:
    def __init__(self, folder: str, capsys: pytest.CaptureFixture[str]) -> None:
        self.double = Double(os.path.join(folder, "double"))
        self.data = os.path.join(folder, "data", "dog-ccpm")
        self.folder = folder
        self.capsys = capsys

    def runs(self, branch: str, kind: str = register.SESSIONS, repository: str = CCPM) -> None:
        piece = Piece(repository, branch, os.path.join(self.folder, "checkout"))
        worktree = os.path.join(self.folder, "worktrees", branch)
        register.write(self.data, Place(piece, worktree, "herdr", {}), kind)

    def answers(self, **recorded: str) -> Callable[[], None]:

        def give() -> None:
            for branch, name in recorded.items():
                self.double.answer(f"gh pr list {branch}", name)

        return give

    def told(self) -> list[dict[str, Any]]:
        return [json.loads(line) for line in self.capsys.readouterr().out.splitlines()]

    def looked_at(self) -> list[str]:
        return [
            call["args"][call["args"].index("--head") + 1]
            for call in self.double.calls()
            if call["args"][:2] == ["pr", "list"]
        ]


@pytest.fixture
def bench(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> _Bench:
    made = _Bench(str(tmp_path), capsys)
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    return made


def _watch(
    bench: _Bench, later: list[Callable[[], None]] | None = None, now: float = RESET - 3600
) -> _Looks:
    looks = _Looks(now, list(later or []))
    with pytest.raises(_Enough):
        _ran(bench, ["pulls"], looks.clock())
    return looks


def _ran(bench: _Bench, argv: list[str], clock: Clock) -> tuple[int, str, str]:
    environ = {"CLAUDE_PLUGIN_DATA": bench.data}
    return main(argv, io.StringIO(""), Outside(environ, "desktop.local", ""), clock)


def _never(_: float) -> None:
    raise AssertionError("the watch paused, where it should have stopped")


_STOPPED = Clock(lambda: RESET, _never)


def test_a_first_look_prints_a_finding_of_a_piece_s_failing_pull_request(bench: _Bench):
    """Given a piece of lovaizu/ccpm on this computer, whose open #250 failed its checks dist and
    tests
    When dog starts the watch, and it makes its first look
    Then the watch prints #250's failure, with its branch, its commit, and the checks that failed"""
    bench.runs(PIECE)
    bench.answers(**{PIECE: "pr list --head, #250 open and failing"})()
    _watch(bench)
    assert bench.told() == [FAILING_250]


def test_a_failed_commit_status_prints_a_finding_by_its_context(bench: _Bench):
    """Given a piece of kubernetes/kubernetes on this computer, whose open #145075 has commit
    statuses alone, of which pull-kubernetes-unit gave an error, pull-kubernetes-e2e-gce failed, and
    tide is pending
    When the watch makes its first look
    Then the watch prints #145075's failure, with the contexts of the two that failed"""
    bench.runs("proxy-collector-metrics", repository="kubernetes/kubernetes")
    recorded = "pr list --head, #145075 open with failed statuses"
    bench.answers(**{"proxy-collector-metrics": recorded})()
    _watch(bench)
    assert bench.told() == [
        {
            "repository": "kubernetes/kubernetes",
            "branch": "proxy-collector-metrics",
            "pull": 145075,
            "into": "master",
            "commit": "f7a0c3f78bcc63a56387d622dfe65bd33228f01a",
            "ci": "failed",
            "checks": ["pull-kubernetes-unit", "pull-kubernetes-e2e-gce"],
        }
    ]


def test_a_failure_met_at_a_look_prints_no_finding_at_the_next(bench: _Bench):
    """Given a watch that met the piece's #250 failing at its first look
    When its next look finds #250 failing on the same commit
    Then the watch prints #250's failure once"""
    bench.runs(PIECE)
    failing = bench.answers(**{PIECE: "pr list --head, #250 open and failing"})
    failing()
    _watch(bench, later=[failing])
    assert bench.told() == [FAILING_250]


def test_a_failure_on_a_commit_pushed_since_prints_a_finding_again(bench: _Bench):
    """Given a watch that met the piece's #250 failing on its commit a1ae869f
    When its next look finds #250 failing on the commit pushed since, 1746874
    Then the watch prints #250's failure on each commit, in that order"""
    bench.runs(PIECE)
    bench.answers(**{PIECE: "pr list --head, #250 open and failing at its commit before"})()
    _watch(bench, later=[bench.answers(**{PIECE: "pr list --head, #250 open and failing"})])
    before = {**FAILING_250, "commit": "a1ae869f2026a4f1d21e141b40e2163f0d6a81c2"}
    assert bench.told() == [before, FAILING_250]


def test_a_piece_with_no_pull_request_prints_no_finding(bench: _Bench):
    """Given a piece on this computer whose branch has no pull request yet
    When the watch makes its first look
    Then the watch prints nothing"""
    bench.runs("12-no-such-branch")
    _watch(bench)
    assert bench.told() == []


@pytest.mark.parametrize(
    ("branch", "recorded", "told"),
    [
        pytest.param(
            PIECE,
            "pr list --head, #250 merged",
            {"repository": CCPM, "branch": PIECE, "pull": 250, "into": "main", "state": "merged"},
            id="merged",
        ),
        pytest.param(
            "300-pair-common-arrangements",
            "pr list --head, #303 closed",
            {
                "repository": CCPM,
                "branch": "300-pair-common-arrangements",
                "pull": 303,
                "into": "main",
                "state": "closed",
            },
            id="closed",
        ),
    ],
)
def test_a_piece_s_pull_request_merged_or_closed_prints_a_finding_once(
    bench: _Bench, branch: str, recorded: str, told: dict[str, Any]
):
    """Given a piece on this computer whose pull request was merged, or closed without a merge
    When the watch makes its first look and the next
    Then the watch prints once that the pull request was merged, or closed, with the branch it
    went into, which each other piece takes in at a merge"""
    bench.runs(branch)
    give = bench.answers(**{branch: recorded})
    give()
    _watch(bench, later=[give])
    assert bench.told() == [told]


def test_a_mend_prints_a_finding_once_ci_passed_on_it(bench: _Bench):
    """Given a mend's worktree on this computer, whose open #251 into 227-solid-2-ways has no check
    yet
    When the watch's next look finds #251's Tests running, the look after finds every check of
    #251 passed, and the last finds the same
    Then the watch prints #251's pass once"""
    bench.runs(MEND, register.MENDS)
    bench.answers(**{MEND: "pr list --head, mend #251 open before its checks"})()
    told_before: list[dict[str, Any]] = []

    def passes() -> None:
        told_before.extend(bench.told())
        bench.answers(**{MEND: "pr list --head, mend #251 open and passed"})()

    _watch(
        bench,
        later=[
            bench.answers(**{MEND: "pr list --head, mend #251 open and running"}),
            passes,
            bench.answers(**{MEND: "pr list --head, mend #251 open and passed"}),
        ],
    )
    assert (told_before, bench.told()) == (
        [],
        [
            {
                "repository": CCPM,
                "branch": MEND,
                "pull": 251,
                "into": "227-solid-2-ways",
                "commit": "554c6201ec2ead6abb307ecb78b53461ea21a7b0",
                "ci": "passed",
            }
        ],
    )


def test_a_mend_prints_a_finding_once_its_commit_statuses_passed_too(bench: _Bench):
    """Given a mend's worktree on this computer, whose open #605829 has every check run passed and
    a commit status pending
    When the watch's next look finds that status passed too
    Then the watch prints #605829's pass at that look alone"""
    mend = "auto-update/snapraid"
    bench.runs(mend, register.MENDS, repository="NixOS/nixpkgs")
    bench.answers(**{mend: "pr list --head, #605829 open with a status pending"})()
    told_before: list[dict[str, Any]] = []

    def passes() -> None:
        told_before.extend(bench.told())
        recorded = "pr list --head, #605829 open with checks and statuses passed"
        bench.answers(**{mend: recorded})()

    _watch(bench, later=[passes])
    assert (told_before, bench.told()) == (
        [],
        [
            {
                "repository": "NixOS/nixpkgs",
                "branch": mend,
                "pull": 605829,
                "into": "master",
                "commit": "9cbfd93bad320a22fe06f6f4de190e5648979b70",
                "ci": "passed",
            }
        ],
    )


def test_a_mend_with_a_check_that_ended_neutral_prints_its_pass(bench: _Bench):
    """Given a mend's open #251 whose checks ended, one of them neutral and each other passed
    When the watch makes its first look
    Then the watch prints #251's pass"""
    bench.runs(MEND, register.MENDS)
    bench.answers(**{MEND: "pr list --head, mend #251 open with a neutral check"})()
    _watch(bench)
    assert bench.told() == [
        {
            "repository": CCPM,
            "branch": MEND,
            "pull": 251,
            "into": "227-solid-2-ways",
            "commit": "554c6201ec2ead6abb307ecb78b53461ea21a7b0",
            "ci": "passed",
        }
    ]


def test_a_piece_s_pull_request_that_ci_passed_prints_no_finding(bench: _Bench):
    """Given a piece on this computer, not a mend, whose open pull request CI passed
    When the watch makes its first look
    Then the watch prints nothing, as only a mend's pass is dog's to act on"""
    bench.runs(MEND)
    bench.answers(**{MEND: "pr list --head, mend #251 open and passed"})()
    _watch(bench)
    assert bench.told() == []


def test_a_mend_merged_prints_no_finding(bench: _Bench):
    """Given a mend's worktree on this computer, whose pull request dog merged
    When the watch makes its first look
    Then the watch prints nothing, as dog merged it itself"""
    bench.runs(PIECE, register.MENDS)
    bench.answers(**{PIECE: "pr list --head, #250 merged"})()
    _watch(bench)
    assert bench.told() == []


def test_each_piece_and_each_mend_on_this_computer_is_looked_at(bench: _Bench):
    """Given two pieces of two repositories on this computer, and a mend
    When the watch makes its first look
    Then it asks gh for the pull request of each piece, by repository and branch, then the mend's,
    in every state, so that a merged or closed one is found"""
    bench.runs("12-invoice-csv", repository="lovaizu/shop")
    bench.runs(PIECE)
    bench.runs(MEND, register.MENDS)
    _watch(bench)
    assert [call["args"][:8] for call in bench.double.calls() if call["args"][0] == "pr"] == [
        ["pr", "list", "--repo", CCPM, "--head", PIECE, "--state", "all"],
        ["pr", "list", "--repo", "lovaizu/shop", "--head", "12-invoice-csv", "--state", "all"],
        ["pr", "list", "--repo", CCPM, "--head", MEND, "--state", "all"],
    ]


def test_a_piece_started_while_the_watch_runs_is_looked_at_from_the_next_look(bench: _Bench):
    """Given a watch with no piece on this computer
    When a piece starts here before its next look
    Then the next look asks gh for the piece's pull request"""

    def starts() -> None:
        bench.runs(PIECE)

    _watch(bench, later=[starts])
    assert bench.looked_at() == [PIECE]


def test_the_watch_looks_again_in_five_minutes_while_much_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with 4938 of 5000 left, an hour before its reset
    When the watch of a piece makes its first look
    Then it pauses five minutes before its next"""
    bench.runs(PIECE)
    assert _watch(bench).paused == [FIVE_MINUTES]


def test_the_watch_widens_its_pause_where_little_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with 30 left, 30 minutes before its reset
    When the watch of a piece makes its first look
    Then it pauses 10 minutes, so that its looks till the reset take a tenth of what's left"""
    bench.runs(PIECE)
    bench.double.answer("gh api rate_limit", "api rate_limit, little left")
    assert _watch(bench, now=RESET - 1800).paused == [600.0]


def test_the_watch_widens_its_pause_by_the_pull_requests_it_looks_at(bench: _Bench):
    """Given GitHub's GraphQL limit with 30 left, 30 minutes before its reset, and two pieces
    When the watch makes its first look
    Then it pauses 20 minutes, as each look costs two of the limit"""
    bench.runs(PIECE)
    bench.runs(MEND)
    bench.double.answer("gh api rate_limit", "api rate_limit, little left")
    assert _watch(bench, now=RESET - 1800).paused == [1200.0]


def test_the_watch_pauses_till_the_reset_where_none_of_the_limit_is_left(bench: _Bench):
    """Given GitHub's GraphQL limit with none left, 20 minutes before its reset
    When the watch of a piece makes its first look
    Then it pauses till the reset"""
    bench.runs(PIECE)
    bench.double.answer("gh api rate_limit", "api rate_limit, none left")
    assert _watch(bench, now=RESET - 1200).paused == [1200.0]


def test_the_watch_looks_again_in_five_minutes_where_gh_cant_tell_the_limit(bench: _Bench):
    """Given gh that can't reach GitHub to tell the limit left
    When the watch of a piece makes its first look
    Then it pauses five minutes before its next"""
    bench.runs(PIECE)
    bench.double.answer("gh api rate_limit", "api rate_limit, offline")
    assert _watch(bench).paused == [FIVE_MINUTES]


def test_a_watch_of_no_piece_looks_again_in_five_minutes_asking_gh_for_no_pull_request(
    bench: _Bench,
):
    """Given no piece and no mend on this computer
    When dog starts the watch
    Then it prints nothing, asks gh for no pull request, and pauses five minutes"""
    looks = _watch(bench)
    assert (looks.paused, bench.told(), bench.looked_at()) == ([FIVE_MINUTES], [], [])


def test_github_out_of_reach_prints_a_finding_once_and_another_once_reached_again(
    bench: _Bench,
):
    """Given a piece on this computer whose #250 fails, and gh that can't reach GitHub
    When the watch's first look and the next can't reach GitHub, and the look after can
    Then the watch prints once that GitHub can't be reached, with gh's words, then that it's
    reached, then #250's failure"""
    bench.runs(PIECE)
    bench.runs(MEND)
    bench.answers(**{PIECE: "pr list --head, offline"})()
    _watch(
        bench,
        later=[lambda: None, bench.answers(**{PIECE: "pr list --head, #250 open and failing"})],
    )
    assert bench.told() == [
        {"github": "unreached", "said": OFFLINE},
        {"github": "reached"},
        FAILING_250,
    ]
    assert bench.looked_at() == [PIECE, PIECE, PIECE, MEND]


def test_a_watch_of_more_than_pulls_gives_the_usage(bench: _Bench):
    """Given a repository named after pulls, as the watch takes none
    When dog starts the watch with it
    Then it exits 2 with the usage, having asked gh nothing"""
    assert _ran(bench, ["pulls", CCPM], _STOPPED) == (2, "", USAGE)
    assert bench.double.calls() == []


def test_a_watch_with_no_data_folder_is_refused(bench: _Bench):
    """Given no CLAUDE_PLUGIN_DATA
    When dog starts the watch
    Then it exits 1 saying to run it with dog's data folder, having asked gh nothing"""
    assert main(["pulls"], io.StringIO(""), Outside({}, "desktop.local", ""), _STOPPED) == (
        1,
        "",
        "watch: CLAUDE_PLUGIN_DATA isn't set: run watch with dog's data folder in it.\n",
    )
    assert bench.double.calls() == []


def test_a_piece_whose_worktree_holds_no_session_is_not_looked_at(bench: _Bench):
    """Given a piece whose worktree a stop kept on this computer, with no session in it
    When the watch makes its first look
    Then it asks gh for no pull request, as no session runs the piece here until its next start"""
    bench.runs(PIECE, register.KEPT)
    _watch(bench)
    assert bench.looked_at() == []


def test_a_finding_reaches_dog_s_conversation_while_the_watch_runs(bench: _Bench):
    """Given a piece on this computer whose #250 fails, and the watch run as dog's conversation
    runs it
    When the watch makes its first look, and pauses
    Then the finding is there to read before the watch ends"""
    bench.runs(PIECE)
    bench.answers(**{PIECE: "pr list --head, #250 open and failing"})()
    with subprocess.Popen(
        [sys.executable, os.path.join(SCRIPTS, "watch"), "pulls"],
        env={**os.environ, "CLAUDE_PLUGIN_DATA": bench.data},
        stdout=subprocess.PIPE,
        text=True,
    ) as watch:
        assert watch.stdout is not None
        try:
            readable, _, _ = select.select([watch.stdout], [], [], 30)
            line = watch.stdout.readline() if readable else ""
        finally:
            watch.kill()
    assert json.loads(line or "null") == FAILING_250
