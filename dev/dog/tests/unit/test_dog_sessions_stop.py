"""The unit cases of sessions' `session stop`, by which /dog:dn ends a piece's session once all it
made lies on GitHub, keeping its worktree."""

from __future__ import annotations

import os

from outside_double import PANE, SESSION_ID, SHORT_ID
from private_bench import BRANCH, SHOP
from sessions_bench import (
    STOP,
    Bench,
    Waits,
    calls,
    git,
    herdr_worktree,
    own_worktree,
    run_piece,
    session_pushes,
    sessions,
    stop,
)

EXIT = "/exit"


def test_stop_with_herdr_gives_rn_s_stop_and_ends_claude_keeping_the_workspace_once_it_pushed(
    shop: Bench,
):
    """Given a session that herdr runs, with nothing made since its start
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having given rn's stop as the user's word, looked again five seconds later,
    and ended Claude Code by its /exit, with herdr's workspace and its worktree kept, and no
    session of the piece runs"""
    worktree = run_piece(shop, herdr=True)
    waits = Waits([session_pushes(worktree)])
    assert stop(shop, True, waits) == (0, "", "")
    assert calls(shop) == [
        ("herdr", ["agent", "prompt", PANE, STOP]),
        ("herdr", ["agent", "prompt", PANE, EXIT]),
    ]
    assert waits.paused == [5.0]
    assert git(worktree, "branch", "--show-current") == BRANCH
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_stop_without_herdr_wakes_the_session_with_rn_s_stop_and_removes_it_once_it_pushed(
    shop: Bench,
):
    """Given a background session whose turn has ended
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having stopped the session and woken it with rn's stop, then stopped and
    removed it, with its worktree kept"""
    worktree = run_piece(shop, herdr=False)
    assert stop(shop, False, Waits([session_pushes(worktree)])) == (0, "", "")
    assert calls(shop) == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["--resume", SESSION_ID, "--bg", "--", STOP]),
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert git(worktree, "branch", "--show-current") == BRANCH


def test_stop_without_herdr_of_a_session_in_a_turn_gives_rn_s_stop_once_the_turn_ends(
    shop: Bench,
):
    """Given a background session in a turn, which ends five seconds later
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having woken the session with rn's stop only once its turn ended"""
    run_piece(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")

    def turn_ends() -> None:
        shop.double.answer("claude agents", "agents --json --all, once the turn ended")

    worktree = own_worktree(shop, BRANCH)
    assert stop(shop, False, Waits([turn_ends, session_pushes(worktree)])) == (0, "", "")
    assert calls(shop)[:4] == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["--resume", SESSION_ID, "--bg", "--", STOP]),
    ]


def test_stop_without_herdr_of_a_session_whose_clear_ended_gives_rn_s_stop_at_once(shop: Bench):
    """Given a background session whose context the user cleared, which Claude Code lists as idle
    but still working
    When sessions runs `session stop`, and the session pushes rn's records after the stop
    Then it exits 0, having looked again only once, for the push"""
    worktree = run_piece(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, once the clear ended")
    waits = Waits([session_pushes(worktree)])
    assert stop(shop, False, waits) == (0, "", "")
    assert waits.paused == [5.0]


def test_stop_without_herdr_of_a_session_whose_turn_outlasts_ten_minutes_is_refused(shop: Bench):
    """Given a background session in a turn that runs on
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying to stop it again once the turn ends, having given no
    word, and the worktree stays"""
    run_piece(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")
    waits = Waits([])
    assert stop(shop, False, waits) == (
        1,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} is in a turn, which a stop would cut short:"
            " stop it again once the turn ends.\n"
        ),
    )
    assert (sum(waits.paused), calls(shop)[-1]) == (
        600.0,
        ("claude", ["agents", "--json", "--all"]),
    )
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_where_no_push_comes_in_ten_minutes_is_refused_leaving_the_session(shop: Bench):
    """Given a session that herdr runs, which pushes nothing after rn's stop
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that no push came since rn's stop, and the worktree
    and the session stay"""
    run_piece(shop, herdr=True)
    waits = Waits([])
    assert stop(shop, True, waits) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as no"
            " push of its branch came since rn's stop, so its session goes on: have the user see"
            " to it there, then stop it again.\n"
        ),
    )
    assert (sum(waits.paused), len(waits.paused)) == (600.0, 120)
    assert os.path.isdir(herdr_worktree(shop, BRANCH))
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout)[0] == 1


def test_stop_of_a_piece_with_changes_not_committed_is_refused_leaving_it_running(shop: Bench):
    """Given a session that pushed rn's records and left a change not committed in its worktree
    When sessions runs `session stop`
    Then it exits 1 after ten minutes saying that the worktree holds changes not committed, and the
    worktree stays"""
    worktree = run_piece(shop, herdr=True)

    def push_and_leave_a_change() -> None:
        session_pushes(worktree)()
        with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
            f.write("print('invoice')\n")

    assert stop(shop, True, Waits([push_and_leave_a_change])) == (
        1,
        "",
        (
            f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as"
            f" {worktree} holds changes not committed, so its session goes on: have the user see"
            " to it there, then stop it again.\n"
        ),
    )
    assert os.path.isdir(worktree)


def test_stop_of_a_piece_with_commits_not_on_github_names_how_many(shop: Bench):
    """Given a session whose branch holds two commits that it didn't push, and that pushes nothing
    after rn's stop
    When sessions runs `session stop`
    Then it exits 1 saying how many commits aren't on GitHub"""
    worktree = run_piece(shop, herdr=True)
    for message in ("one", "two"):
        git(worktree, "commit", "--quiet", "--allow-empty", "--message", message)
    assert stop(shop, True, Waits([]))[2] == (
        f"sessions: {SHOP} {BRANCH} isn't whole on GitHub ten minutes after rn's stop, as"
        f" {worktree} holds 2 commits not on GitHub, so its session goes on: have the user see to"
        " it there, then stop it again.\n"
    )


def test_stop_with_herdr_where_the_agent_waits_at_a_question_gives_herdrs_words(shop: Bench):
    """Given a session that herdr runs, waiting at a question of Claude Code's interface
    When sessions runs `session stop`
    Then it exits 2 with herdr's words, and the worktree stays"""
    run_piece(shop, herdr=True)
    shop.double.answer(
        "herdr agent prompt", "agent prompt, while the agent waits at a question of its interface"
    )
    assert stop(shop, True, Waits([])) == (
        2,
        "",
        (
            f"sessions: herdr didn't give the word to the session of {SHOP} {BRANCH}, in its"
            f" workspace {BRANCH}: agent w8:p1 is blocked and requires interactive input\n"
        ),
    )
    assert os.path.isdir(herdr_worktree(shop, BRANCH))


def test_stop_without_herdr_of_a_session_deleted_in_agent_view_keeps_its_worktree(shop: Bench):
    """Given a background session that the user deleted in Claude Code's agent view, which left
    nothing unpushed
    When sessions runs `session stop`
    Then it exits 0 at once, having given no word and stopped nothing, with the worktree kept"""
    run_piece(shop, herdr=False)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(shop, False, "session", "stop", SHOP, BRANCH) == (0, "", "")
    assert calls(shop) == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["agents", "--json", "--all"]),
    ]
    assert os.path.isdir(own_worktree(shop, BRANCH))


def test_stop_without_herdr_where_claude_cant_stop_the_session_gives_claudes_words(shop: Bench):
    """Given a background session that Claude Code lists, and that it no longer finds to stop, as
    where the user deleted it in agent view at that moment
    When sessions runs `session stop`
    Then it exits 2 with claude's words, leaving the worktree"""
    run_piece(shop, herdr=False)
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
    """Given a background session still ending its turn as it's woken, so that Claude Code starts
    a copy of it
    When sessions runs `session stop`
    Then it exits 2 saying to stop it again, with Claude Code's words, having stopped and removed
    the copy, and the worktree stays"""
    run_piece(shop, herdr=False)
    shop.double.answer("claude --resume", "--resume --bg, while the session still runs")
    assert stop(shop, False, Waits([])) == (
        2,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: stop the session again. Claude Code"
            " said: note: session ae3a82bb is already running in the background, so this started a"
            " copy as afadc0dd. `claude attach ae3a82bb` opens the original.\n"
        ),
    )
    assert calls(shop)[-2:] == [("claude", ["stop", "afadc0dd"]), ("claude", ["rm", "afadc0dd"])]
    assert os.path.exists(own_worktree(shop, BRANCH))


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
