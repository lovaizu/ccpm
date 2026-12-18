"""The unit cases of ci's `pulls watch`, by which pair hears of each new CI failure of an open pull
request, and of each mend that CI passed, with no model and within GitHub's rate limit."""

from __future__ import annotations

from ci.command import USAGE
from ci_bench import CCPM, FAILING_250, FIVE_MINUTES, RESET, Bench, kept, stopped, watch


def test_a_repository_with_no_open_pull_request_keeps_no_notice(bench: Bench):
    """Given lovaizu/repofiles, with no pull request open
    When the watch of it makes its first look
    Then pair's notices hold nothing"""
    watch(bench, "lovaizu/repofiles", first={"gh pr list": "pr list, none open"})
    assert kept(bench.data) == []


def test_each_repository_named_is_looked_at(bench: Bench):
    """Given two repositories, each with #250 failing as lovaizu/ccpm's
    When pair starts the watch of both, and it makes its first look
    Then pair's notices hold #250's failure of each repository, in the order named"""
    watch(bench, CCPM, "lovaizu/shop")
    assert kept(bench.data) == [FAILING_250, {**FAILING_250, "repository": "lovaizu/shop"}]


def test_a_mend_keeps_a_notice_once_ci_passed_on_it(bench: Bench):
    """Given lovaizu/ccpm's open #251, a mend into #232's branch, with no check yet, beside #231
    into main, whose checks all passed
    When the watch's next look finds #251's Tests running, the look after finds every check of
    #251 passed, and the last finds the same
    Then pair's notices hold #250's failure, then #251's pass once, and nothing of #231"""
    watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, with mend #251 before its checks"},
        later=[
            {"gh pr list": "pr list, with mend #251 running"},
            {"gh pr list": "pr list, with mend #251 passed"},
            {"gh pr list": "pr list, with mend #251 passed"},
        ],
    )
    assert kept(bench.data) == [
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


def test_the_watch_looks_again_in_five_minutes_while_much_of_the_limit_is_left(bench: Bench):
    """Given GitHub's GraphQL limit with 4938 of 5000 left, an hour before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses five minutes before its next"""
    looks = watch(bench, CCPM)
    assert looks.paused == [FIVE_MINUTES]


def test_the_watch_widens_its_pause_where_little_of_the_limit_is_left(bench: Bench):
    """Given GitHub's GraphQL limit with 30 left, 30 minutes before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses 10 minutes, so that its looks till the reset take a tenth of what's left"""
    looks = watch(
        bench, CCPM, first={"gh api rate_limit": "api rate_limit, little left"}, now=RESET - 1800
    )
    assert looks.paused == [600.0]


def test_the_watch_pauses_till_the_reset_where_none_of_the_limit_is_left(bench: Bench):
    """Given GitHub's GraphQL limit with none left, 20 minutes before its reset
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses till the reset"""
    looks = watch(
        bench, CCPM, first={"gh api rate_limit": "api rate_limit, none left"}, now=RESET - 1200
    )
    assert looks.paused == [1200.0]


def test_the_watch_looks_again_in_five_minutes_where_gh_cant_tell_the_limit(bench: Bench):
    """Given gh that can't reach GitHub to tell the limit left
    When the watch of lovaizu/ccpm makes its first look
    Then it pauses five minutes before its next"""
    looks = watch(bench, CCPM, first={"gh api rate_limit": "api rate_limit, offline"})
    assert looks.paused == [FIVE_MINUTES]


def test_a_later_look_that_gh_cant_make_is_made_again_after_the_pause(bench: Bench):
    """Given a watch of lovaizu/ccpm whose first look found no pull request open
    When its next look can't reach GitHub, and the look after finds #250 failing
    Then the watch pauses five minutes after each look, and pair's notices hold #250's failure"""
    looks = watch(
        bench,
        CCPM,
        first={"gh pr list": "pr list, none open"},
        later=[{"gh pr list": "pr list, offline"}, {"gh pr list": "pr list"}],
    )
    assert (looks.paused, kept(bench.data)) == ([FIVE_MINUTES] * 3, [FAILING_250])


def test_a_first_look_that_gh_cant_make_stops_the_watch_with_ghs_words(bench: Bench):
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
    assert stopped(bench.environ(), "pulls", "watch", "lovaizu/nonexistent-xyz") == (2, "", said)
    assert kept(bench.data) == []


def test_a_repository_not_named_as_owner_and_name_is_refused(bench: Bench):
    """Given a repository named as ccpm alone
    When pair starts the watch of lovaizu/ccpm and ccpm
    Then the watch exits 1 naming the word and the form it takes, having asked gh nothing"""
    said = (
        "ci: ccpm isn't a repository named as <owner>/<repository>: name it so, such as"
        " lovaizu/ccpm.\n"
    )
    assert stopped(bench.environ(), "pulls", "watch", CCPM, "ccpm") == (1, "", said)
    assert bench.double.calls() == []


def test_a_watch_without_pairs_data_folder_is_refused(bench: Bench):
    """Given no data folder of pair's in CLAUDE_PLUGIN_DATA
    When the watch of lovaizu/ccpm starts
    Then it exits 1 saying how to give the folder, having asked gh nothing"""
    assert stopped({}, "pulls", "watch", CCPM) == (
        1,
        "",
        "ci: CLAUDE_PLUGIN_DATA isn't set: run ci with pair's data folder in it.\n",
    )
    assert bench.double.calls() == []


def test_a_watch_of_no_repository_gives_the_usage(bench: Bench):
    """Given no repository named
    When pair starts the watch
    Then it exits 2 with the usage"""
    assert stopped(bench.environ(), "pulls", "watch") == (2, "", USAGE)
