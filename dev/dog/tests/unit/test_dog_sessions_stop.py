from __future__ import annotations

import os

import pytest
from outside_double import PANE, SESSION_ID, SHORT_ID
from private_bench import BRANCH, SHOP, records
from sessions_bench import (
    STOP,
    Bench,
    Waits,
    branches,
    calls,
    git,
    herdr_worktree,
    outside,
    own_worktree,
    session_pushes,
    sessions,
    shows,
    start,
    start_piece_forgetting_calls,
    stop,
    turn_begins,
    turn_ends,
)

EXIT = "/exit"
LIST = ("claude", ["agents", "--json", "--all"])
GET = ("herdr", ["agent", "get", PANE])
LOGS = ("claude", ["logs", SHORT_ID])
WAKE = ("claude", ["--resume", SESSION_ID, "--bg", "--", STOP])
with_each_tool = pytest.mark.parametrize("herdr", [True, False], ids=["herdr", "claude"])


def test_stop_with_herdr_gives_rn_s_stop_and_ends_claude_keeping_the_workspace_once_it_pushed(
    shop: Bench,
):
    """Given a session that herdr runs
    When sessions runs `session stop`, and the session pushes rn's records in the turn that takes
    the stop
    Then it exits 0, having given rn's stop as the user's word and ended Claude Code by its /exit
    once that turn ended, with herdr's workspace and its worktree kept, and no session of the piece
    runs"""
    worktree = start_piece_forgetting_calls(shop, herdr=True)
    waits = Waits([turn_begins(shop), turn_ends(shop, session_pushes(worktree))])
    assert stop(shop, True, waits) == (0, "", "")
    assert calls(shop) == [
        GET,
        ("herdr", ["agent", "prompt", PANE, STOP]),
        GET,
        GET,
        GET,
        ("herdr", ["agent", "prompt", PANE, EXIT]),
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_stop_without_herdr_wakes_the_session_with_rn_s_stop_and_removes_it_once_it_pushed(
    shop: Bench,
):
    """Given a background session whose turn has ended
    When sessions runs `session stop`, and the session pushes rn's records in the turn that takes
    the stop
    Then it exits 0, having stopped the session and woken it with rn's stop, then stopped and
    removed it once that turn ended, with its worktree kept"""
    worktree = start_piece_forgetting_calls(shop, herdr=False)
    waits = Waits([turn_begins(shop), turn_ends(shop, session_pushes(worktree))])
    assert stop(shop, False, waits) == (0, "", "")
    assert calls(shop) == [
        LIST,
        ("claude", ["stop", SHORT_ID]),
        LOGS,
        WAKE,
        LIST,
        LIST,
        LIST,
        LIST,
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH


@with_each_tool
def test_stop_where_rn_had_nothing_to_push_ends_the_session_once_its_turn_ended(
    shop: Bench, herdr: bool
):
    """Given a session with all it made on GitHub
    When sessions runs `session stop`, and rn's stop pushes nothing
    Then it exits 0 at the first look after the turn that took the stop ended, and no session of the
    piece runs"""
    start_piece_forgetting_calls(shop, herdr)
    waits = Waits([turn_begins(shop), turn_ends(shop)])
    assert stop(shop, herdr, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0]
    assert sessions(shop, herdr, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


@with_each_tool
def test_stop_before_the_turn_that_takes_it_begins_waits_for_that_turn(shop: Bench, herdr: bool):
    """Given a session with all it made on GitHub, which its tool still shows in no turn for two
    looks after rn's stop
    When sessions runs `session stop`
    Then it exits 0 only once that turn began and ended"""
    start_piece_forgetting_calls(shop, herdr)
    no_turn_yet = shows(
        shop, "agent get, before a turn", "agents --json --all, once woken, before a turn"
    )
    waits = Waits([no_turn_yet, no_turn_yet, turn_begins(shop), turn_ends(shop)])
    assert stop(shop, herdr, waits) == (0, "", "")
    assert waits.paused == [0.25, 0.25, 0.25, 5.0]


def test_stop_with_herdr_whose_turn_fell_between_two_looks_ends_the_session(shop: Bench):
    """Given a session that herdr runs, whose turn on rn's stop begins and ends between two looks
    When sessions runs `session stop`
    Then it exits 0 at the next look"""
    start_piece_forgetting_calls(shop, herdr=True)
    waits = Waits([turn_ends(shop)])
    assert stop(shop, True, waits) == (0, "", "")
    assert waits.paused == [0.25]


def test_stop_with_herdr_whose_ended_turn_the_user_saw_ends_the_session(shop: Bench):
    """Given a session that herdr runs, whose pane the user looks at once its turn on rn's stop
    ended
    When sessions runs `session stop`
    Then it exits 0 at the first look after that"""
    start_piece_forgetting_calls(shop, herdr=True)
    seen = shows(
        shop,
        "agent get, once the user saw the ended turn",
        "agents --json --all, once the turn ended",
    )
    waits = Waits([turn_begins(shop), seen])
    assert stop(shop, True, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0]


@with_each_tool
def test_stop_whose_turn_stops_at_a_question_waits_for_that_turn_to_end(shop: Bench, herdr: bool):
    """Given a session with all it made on GitHub, whose turn on rn's stop asks its user a question
    When sessions runs `session stop`, and the turn ends once the user answered
    Then it exits 0 only once that turn ended"""
    start_piece_forgetting_calls(shop, herdr)
    asks = shows(
        shop,
        "agent get, at a question in the turn",
        "agents --json --all, at a question in the turn",
    )
    answered_turn_ends = shows(
        shop,
        "agent get, once the next turn ended out of the user's sight",
        "agents --json --all, once the turn ended",
    )
    waits = Waits([turn_begins(shop), asks, answered_turn_ends])
    assert stop(shop, herdr, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0, 5.0]


@with_each_tool
def test_stop_whose_turn_goes_on_for_ten_minutes_is_refused_leaving_the_session(
    shop: Bench, herdr: bool
):
    """Given a session with all it made on GitHub, whose turn on rn's stop runs on
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that rn's stop hasn't ended, and the worktree and the
    session stay, as the stop waits up to ten minutes, as a running turn has to end and rn to
    push"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    waits = Waits([turn_begins(shop)])
    assert stop(shop, herdr, waits) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't stopped, as rn's stop hasn't ended there after ten"
            " minutes: have the user see to it there, then stop it again.\n"
        ),
    )
    assert sum(waits.paused) == 600.25
    assert os.path.isdir(worktree)
    assert sessions(shop, herdr, "session", "check", SHOP, BRANCH, shop.checkout)[0] == 1


def test_stop_with_herdr_of_a_session_in_a_turn_gives_rn_s_stop_once_the_turn_ends(shop: Bench):
    """Given a session that herdr runs, in a turn that ends five seconds later
    When sessions runs `session stop`
    Then it exits 0 once the next turn, which took rn's stop, ended, having given the stop only once
    the first turn ended"""
    start_piece_forgetting_calls(shop, herdr=True)
    turn_begins(shop)()
    claude = "agents --json --all, once the turn ended"
    next_begins = shows(shop, "agent get, while the next turn runs", claude)
    next_ends = shows(shop, "agent get, once the next turn ended out of the user's sight", claude)
    waits = Waits([turn_ends(shop), next_begins, next_ends])
    assert stop(shop, True, waits) == (0, "", "")
    assert waits.paused == [5.0, 0.25, 5.0]
    assert calls(shop)[:3] == [GET, GET, ("herdr", ["agent", "prompt", PANE, STOP])]


def test_stop_without_herdr_of_a_session_in_a_turn_gives_rn_s_stop_once_the_turn_ends(
    shop: Bench,
):
    """Given a background session in a turn, which ends five seconds later
    When sessions runs `session stop`
    Then it exits 0 once the next turn, which took rn's stop, ended, having woken the session with
    the stop only once the first turn ended"""
    start_piece_forgetting_calls(shop, herdr=False)
    turn_begins(shop)()
    waits = Waits([turn_ends(shop), turn_begins(shop), turn_ends(shop)])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [5.0, 0.25, 5.0]
    assert calls(shop)[:5] == [LIST, LIST, ("claude", ["stop", SHORT_ID]), LOGS, WAKE]


def test_stop_without_herdr_of_a_session_at_a_question_gives_rn_s_stop_at_once(shop: Bench):
    """Given a background session whose turn waits at a question to its user
    When sessions runs `session stop`
    Then it exits 0 once the turn that took rn's stop ended, having stopped the session at its
    question and woken it with the stop, with no wait for an answer"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, at a question in the turn")
    waits = Waits([turn_begins(shop), turn_ends(shop)])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0]
    assert calls(shop)[:4] == [LIST, ("claude", ["stop", SHORT_ID]), LOGS, WAKE]


def test_stop_without_herdr_wakes_the_session_only_once_it_ended(shop: Bench):
    """Given a background session at rest, which goes on ending for a moment after Claude Code's
    stop
    When sessions runs `session stop`
    Then it exits 0, having woken the session with rn's stop only once Claude Code had no more logs
    of it"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude logs", "logs, while the stopped session is still ending")

    def session_ended() -> None:
        shop.double.answer("claude logs", "logs, once the stopped session ended")

    waits = Waits([session_ended, turn_begins(shop), turn_ends(shop)])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [0.25, 0.25, 5.0]
    assert calls(shop)[:5] == [LIST, ("claude", ["stop", SHORT_ID]), LOGS, LOGS, WAKE]


def test_stop_without_herdr_of_a_session_whose_clear_ended_gives_rn_s_stop_at_once(shop: Bench):
    """Given a background session whose context the user cleared, which Claude Code lists as idle
    but still working
    When sessions runs `session stop`
    Then it exits 0, having waited only for the turn that took the stop"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, once the clear ended")
    waits = Waits([turn_begins(shop), turn_ends(shop)])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0]


@with_each_tool
def test_stop_of_a_session_whose_turn_outlasts_ten_minutes_is_refused(shop: Bench, herdr: bool):
    """Given a session in a turn that runs on
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying to stop it again once the turn ends, having given no
    word, and the worktree stays"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    turn_begins(shop)()
    waits = Waits([])
    assert stop(shop, herdr, waits) == (
        1,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} is still in a turn after ten minutes, so it"
            " didn't get rn's stop: stop it again once the turn ends.\n"
        ),
    )
    assert sum(waits.paused) == 600.0
    assert calls(shop) == [GET if herdr else LIST] * 121
    assert os.path.isdir(worktree)


@with_each_tool
def test_stop_of_a_piece_with_changes_not_committed_is_refused_leaving_it_running(
    shop: Bench, herdr: bool
):
    """Given a session that pushed rn's records and left a change not committed in its worktree
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that the worktree holds changes not committed, and the
    worktree and the session stay"""
    worktree = start_piece_forgetting_calls(shop, herdr)

    def push_and_leave_a_change() -> None:
        session_pushes(worktree)()
        with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
            f.write("print('invoice')\n")

    waits = Waits([turn_begins(shop), turn_ends(shop, push_and_leave_a_change)])
    assert stop(shop, herdr, waits) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't stopped, as {worktree} holds changes not committed"
            " after ten minutes: have the user see to it there, then stop it again.\n"
        ),
    )
    assert os.path.isdir(worktree)
    assert sessions(shop, herdr, "session", "check", SHOP, BRANCH, shop.checkout)[0] == 1


@with_each_tool
def test_stop_of_a_piece_with_commits_not_on_github_names_how_many(shop: Bench, herdr: bool):
    """Given a session whose branch holds two commits that it didn't push, and that pushes nothing
    after rn's stop
    When sessions runs `session stop`
    Then it exits 1 saying how many commits aren't on GitHub"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    for message in ("one", "two"):
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", message)
    assert stop(shop, herdr, Waits([turn_begins(shop), turn_ends(shop)])) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't stopped, as {worktree} holds 2 commits not on GitHub"
            " after ten minutes: have the user see to it there, then stop it again.\n"
        ),
    )


@with_each_tool
def test_stop_where_a_later_turn_pushes_what_was_left_ends_once_that_turn_ended(
    shop: Bench, herdr: bool
):
    """Given a session whose turn on rn's stop left a commit not pushed
    When sessions runs `session stop`, and the session pushes it early in a later turn
    Then it exits 0 only once that turn ended too"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    git(worktree, "commit", "--quiet", "--allow-empty", "--message", "one")

    def later_turn_pushes() -> None:
        session_pushes(worktree)()
        shows(
            shop, "agent get, while the next turn runs", "agents --json --all, while the turn runs"
        )()

    later_turn_ends = shows(
        shop,
        "agent get, once the next turn ended out of the user's sight",
        "agents --json --all, once the turn ended",
    )
    waits = Waits([turn_begins(shop), turn_ends(shop), later_turn_pushes, later_turn_ends])
    assert stop(shop, herdr, waits) == (0, "", "")
    assert waits.paused == [0.25, 5.0, 5.0, 5.0]


def test_stop_with_herdr_where_the_agent_waits_at_a_question_gives_herdrs_words(shop: Bench):
    """Given a session that herdr runs, waiting at a question of Claude Code's interface
    When sessions runs `session stop`
    Then it exits 2 at once with herdr's words, and the worktree stays"""
    start_piece_forgetting_calls(shop, herdr=True)
    shop.double.answer("herdr agent get", "agent get, at a question in the turn")
    shop.double.answer(
        "herdr agent prompt", "agent prompt, while the agent waits at a question of its interface"
    )
    waits = Waits([])
    assert stop(shop, True, waits) == (
        2,
        "",
        (
            f"sessions: herdr didn't give the word to the session of {SHOP} {BRANCH}, in its"
            f" workspace {BRANCH}: agent w8:p1 is blocked and requires interactive input\n"
        ),
    )
    assert waits.paused == []
    assert os.path.isdir(herdr_worktree(shop, BRANCH))


def test_stop_without_herdr_of_a_session_deleted_in_agent_view_keeps_its_worktree(shop: Bench):
    """Given a background session that the user deleted in Claude Code's agent view, which left
    nothing unpushed
    When sessions runs `session stop`
    Then it exits 0 at once, having given no word and stopped nothing, with the worktree kept"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(shop, False, "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop) == [LIST, LIST, LIST]
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_without_herdr_of_a_session_deleted_once_it_took_rn_s_stop_ends(shop: Bench):
    """Given a background session with all it made on GitHub, which the user deletes in Claude
    Code's agent view just after it took rn's stop, before a look shows its turn
    When sessions runs `session stop`
    Then it exits 0 at the next look, with the worktree kept"""
    start_piece_forgetting_calls(shop, herdr=False)

    def deleted() -> None:
        shop.double.answer("claude agents", "agents --json --all, with no background session")

    waits = Waits([deleted])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [0.25]
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_with_herdr_of_an_agent_that_the_user_ended_gives_herdrs_words(shop: Bench):
    """Given a session that herdr ran, whose Claude Code the user ended in its pane
    When sessions runs `session stop`
    Then it exits 2 with herdr's words, and the worktree stays"""
    start_piece_forgetting_calls(shop, herdr=True)
    shop.double.answer("herdr agent get", "agent get, of a pane whose agent ended")
    assert stop(shop, True, Waits([])) == (
        2,
        "",
        (
            f"sessions: herdr didn't show the session of {SHOP} {BRANCH}, in its workspace"
            f" {BRANCH}: agent target w8:p1 not found\n"
        ),
    )
    assert os.path.isdir(herdr_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_cant_stop_the_session_gives_claudes_words(shop: Bench):
    """Given a background session that Claude Code lists, and that it no longer finds to stop, as
    where the user deleted it in agent view at that moment
    When sessions runs `session stop`
    Then it exits 2 with claude's words, leaving the worktree"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude stop", "stop, of a session that isn't there")
    assert stop(shop, False, Waits([])) == (
        2,
        "",
        (
            f"sessions: claude stop failed for the session of {SHOP} {BRANCH}: No session"
            f" matching '{SHORT_ID}'. Run 'claude agents' to list running sessions.\n"
        ),
    )
    assert os.path.exists(own_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_starts_a_copy_removes_it_and_says_to_stop_again(
    shop: Bench,
):
    """Given a background session that Claude Code still counts as running as it's woken, so that
    it starts a copy of it
    When sessions runs `session stop`
    Then it exits 2 saying to stop it again, with Claude Code's words, having stopped and removed
    the copy, and the worktree stays"""
    start_piece_forgetting_calls(shop, herdr=False)
    shop.double.answer("claude --resume", "--resume --bg, while the session still runs")
    assert stop(shop, False, Waits([])) == (
        2,
        "",
        (
            f"sessions: Claude Code still counted the session of {SHOP} {BRANCH} as running, so it"
            " started a copy in place of waking it, which sessions removed: stop the session again."
            " Claude Code said: note: session ae3a82bb is already running in the background, so"
            " this started a copy as afadc0dd. `claude attach ae3a82bb` opens the original.\n"
        ),
    )
    assert calls(shop)[-2:] == [("claude", ["stop", "afadc0dd"]), ("claude", ["rm", "afadc0dd"])]
    assert os.path.exists(own_worktree(shop, BRANCH))


@with_each_tool
def test_a_piece_set_aside_once_stopped_keeps_its_worktree_and_branch_and_starts_no_session(
    shop: Bench, herdr: bool
):
    """Given a piece whose session `session stop` ended, and that the user set aside, so that
    records ran `piece deactivate`
    When sessions runs `session start` for it
    Then it exits 1 as the piece runs on no computer, having run no program, with its worktree on
    its branch as the stop left it"""
    worktree = start_piece_forgetting_calls(shop, herdr)
    waits = Waits([turn_begins(shop), turn_ends(shop, session_pushes(worktree))])
    stop(shop, herdr, waits)
    stood = git(worktree, "rev-parse", "HEAD")
    records(outside(shop, herdr), "piece", "deactivate", SHOP, BRANCH)
    shop.double.forget_calls()
    assert start(shop, herdr, request=None) == (
        1,
        "",
        f"sessions: {SHOP} {BRANCH} was stopped and runs on no computer: take it first.\n",
    )
    assert shop.double.calls() == []
    assert (git(worktree, "rev-parse", BRANCH), branches(shop)) == (stood, [BRANCH, "main"])


def test_stop_of_a_piece_with_no_session_here_is_refused(shop: Bench):
    """Given no session of lovaizu/shop 12-invoice-csv on this computer
    When sessions runs `session stop` for it
    Then it exits 1 saying to start it first"""
    assert sessions(shop, True, "session", "stop", SHOP, BRANCH) == (
        1,
        "",
        (
            f"sessions: no session of {SHOP} {BRANCH} runs on this computer: start it by session"
            " start.\n"
        ),
    )
