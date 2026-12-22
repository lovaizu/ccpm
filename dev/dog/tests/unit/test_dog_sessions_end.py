"""The unit cases of sessions' `session end`, by which dog ends a piece on this computer with the
parts that go."""

from __future__ import annotations

import os

import pytest
from outside_double import PANE, SHORT_ID, WORKSPACE
from private_bench import BRANCH, SHOP, records
from sessions_bench import (
    Bench,
    branches,
    calls,
    git,
    herdr_worktree,
    hook_input,
    outside,
    own_worktree,
    ready,
    run_piece,
    sessions,
    stopped_piece,
)

EXIT = "/exit"


def _end(shop: Bench, herdr: bool, *parts: str) -> tuple[int, str, str]:
    return sessions(shop, herdr, "session", "end", SHOP, BRANCH, shop.checkout, *parts)


def test_end_at_a_merge_with_herdr_removes_the_workspace_and_the_branch_without_rn_s_stop(
    shop: Bench,
):
    """Given a session that herdr runs, whose pull request the user merged, which pushes nothing
    more
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0 at once, having given no word and had herdr remove the workspace and its
    worktree, with the branch gone from the checkout, and no session of the piece runs"""
    run_piece(shop, herdr=True)
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert calls(shop) == [("herdr", ["worktree", "remove", "--workspace", WORKSPACE])]
    assert not os.path.exists(herdr_worktree(shop, BRANCH))
    assert branches(shop) == ["main"]
    assert sessions(shop, True, "session", "check", SHOP, BRANCH, shop.checkout) == (0, "", "")


def test_end_at_a_merge_without_herdr_removes_the_background_session_its_worktree_and_branch(
    shop: Bench,
):
    """Given a background session, whose pull request the user merged
    When sessions runs `session end` with branch, worktree, and session, in any order
    Then it exits 0, having stopped and removed the session with no word given, and removed its
    worktree and branch"""
    run_piece(shop, herdr=False)
    assert _end(shop, False, "branch", "worktree", "session") == (0, "", "")
    assert calls(shop) == [
        ("claude", ["agents", "--json", "--all"]),
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["rm", SHORT_ID]),
    ]
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert branches(shop) == ["main"]


def test_end_of_a_piece_with_no_session_here_deletes_the_branch_that_the_checkout_holds(
    shop: Bench,
):
    """Given a piece that runs on no computer, merged while dog didn't run, whose branch the
    checkout still holds
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having run no program but git, with the branch gone from the checkout"""
    git(shop.checkout, "branch", BRANCH)
    assert _end(shop, False, "session", "worktree", "branch") == (0, "", "")
    assert shop.double.calls() == []
    assert branches(shop) == ["main"]


def test_end_of_a_piece_whose_branch_the_checkout_lacks_leaves_the_checkout_as_it_was(
    shop: Bench,
):
    """Given a piece that ran on another computer alone, merged while dog didn't run, of which the
    checkout holds no branch
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having changed nothing"""
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert (shop.double.calls(), branches(shop)) == ([], ["main"])


def test_end_keeping_all_leaves_the_session_whose_renewal_then_adds_nothing(shop: Bench):
    """Given a session that herdr runs, whose pull request was closed without a merge, of which the
    user keeps all, and whose record dog moved among the ended
    When sessions runs `session end` with no part, and later the knowledge hook runs
    `session renew` in the session
    Then the end exits 0, having given no word and removed nothing, and the renewal exits 0
    printing nothing, so that the session's compaction or clear goes on"""
    run_piece(shop, herdr=True)
    records(outside(shop, False), "piece", "end", SHOP, BRANCH)
    assert _end(shop, True) == (0, "", "")
    worktree = herdr_worktree(shop, BRANCH)
    assert calls(shop) == []
    assert os.path.isdir(worktree)
    assert branches(shop) == [BRANCH, "main"]
    assert sessions(shop, True, "session", "renew", given=hook_input(worktree)) == (0, "", "")


def test_end_of_the_session_alone_without_herdr_keeps_its_worktree_and_branch(shop: Bench):
    """Given a background session, whose pull request was closed, and the user's word that only
    the session goes
    When sessions runs `session end` with session
    Then it exits 0, having stopped and removed the session, with its worktree and branch kept"""
    run_piece(shop, herdr=False)
    assert _end(shop, False, "session") == (0, "", "")
    assert calls(shop)[-2:] == [("claude", ["stop", SHORT_ID]), ("claude", ["rm", SHORT_ID])]
    assert os.path.isdir(own_worktree(shop, BRANCH))
    assert branches(shop) == [BRANCH, "main"]


def test_end_of_the_session_alone_with_herdr_ends_claude_keeping_the_workspace(shop: Bench):
    """Given a session that herdr runs, and the user's word that only the session goes
    When sessions runs `session end` with session
    Then it exits 0, having ended Claude Code by its /exit, with herdr's workspace, its worktree,
    and the branch kept"""
    run_piece(shop, herdr=True)
    assert _end(shop, True, "session") == (0, "", "")
    assert calls(shop) == [("herdr", ["agent", "prompt", PANE, EXIT])]
    assert os.path.isdir(herdr_worktree(shop, BRANCH))
    assert branches(shop) == [BRANCH, "main"]


@pytest.mark.parametrize(
    ("parts", "refused"),
    [
        pytest.param(
            ("worktree",),
            f"the session of {SHOP} {BRANCH} runs in its worktree, which can't go while the session"
            " stays: remove the session with it, or keep the worktree.",
            id="the worktree without the session",
        ),
        pytest.param(
            ("session", "branch"),
            f"the branch of {SHOP} {BRANCH} is the one that its worktree holds, which git deletes"
            " only once the worktree is gone: remove the worktree with it, or keep the branch.",
            id="the branch without the worktree",
        ),
    ],
)
def test_end_of_a_part_that_can_t_go_while_another_stays_is_refused(
    shop: Bench, parts: tuple[str, ...], refused: str
):
    """Given a background session, and the user's word that its worktree goes while the session
    stays, or its branch while the worktree stays
    When sessions runs `session end` with those parts
    Then it exits 1 saying why the part can't go alone, having changed nothing"""
    run_piece(shop, herdr=False)
    assert _end(shop, False, *parts) == (1, "", f"sessions: {refused}\n")
    assert (calls(shop), branches(shop)) == ([], [BRANCH, "main"])


def test_end_of_a_worktree_with_changes_not_committed_is_refused(shop: Bench):
    """Given a background session whose worktree holds a change not committed
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 1 saying that the worktree holds changes no merge or push holds, having changed
    nothing"""
    worktree = run_piece(shop, herdr=False)
    with open(os.path.join(worktree, "invoice.py"), "w", encoding="utf-8") as f:
        f.write("print('invoice')\n")
    assert _end(shop, False, "session", "worktree", "branch") == (
        1,
        "",
        (
            f"sessions: {worktree} holds changes not committed, which no merge or push holds: have"
            " the user commit, push, or discard them in the piece's session, or keep the"
            " worktree.\n"
        ),
    )
    assert (calls(shop), branches(shop)) == ([], [BRANCH, "main"])


@pytest.mark.parametrize(
    "parts",
    [
        pytest.param(("pane",), id="a part that a piece hasn't"),
        pytest.param(("branch", "branch"), id="a part twice"),
    ],
)
def test_end_with_parts_out_of_form_is_refused(shop: Bench, parts: tuple[str, ...]):
    """Given a part that a piece hasn't, or one named twice
    When sessions runs `session end` with it
    Then it exits 1 saying which parts it takes"""
    assert _end(shop, False, *parts) == (
        1,
        "",
        (
            f"sessions: {' '.join(parts)!r} isn't a list of the parts of a piece that go, each of"
            " session, worktree, and branch at most once, such as session worktree branch at its"
            " merge.\n"
        ),
    )


def test_end_at_a_merge_of_a_worktree_a_stop_kept_with_herdr_removes_it_and_the_branch(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept in herdr's workspace, whose pull request the user
    merged while dog didn't run
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having given no word and had herdr remove the workspace and its worktree, with
    the branch gone from the checkout"""
    worktree = stopped_piece(shop, herdr=True)
    before = len(calls(shop))
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert calls(shop)[before:] == [("herdr", ["worktree", "remove", "--workspace", WORKSPACE])]
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]


def test_end_at_a_merge_of_a_kept_worktree_whose_workspace_the_user_closed_removes_it(
    shop: Bench,
):
    """Given a piece whose worktree a stop kept, whose workspace the user closed in herdr, leaving
    the worktree, and whose pull request the user merged
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having removed the worktree and the branch"""
    worktree = stopped_piece(shop, herdr=True)
    shop.double.answer("herdr worktree remove", "worktree remove, of a workspace that isn't there")
    assert _end(shop, True, "session", "worktree", "branch") == (0, "", "")
    assert not os.path.exists(worktree)
    assert branches(shop) == ["main"]


def test_end_of_a_worktree_ready_made_without_herdr_removes_it_and_the_branch(shop: Bench):
    """Given a piece whose worktree session ready made outside herdr, with no session started in
    it, which the user called off
    When sessions runs `session end` with session, worktree, and branch
    Then it exits 0, having run no claude, with the worktree and the branch gone"""
    ready(shop, herdr=False)
    assert _end(shop, False, "session", "worktree", "branch") == (0, "", "")
    assert shop.double.calls() == []
    assert not os.path.exists(own_worktree(shop, BRANCH))
    assert branches(shop) == ["main"]


def test_end_of_the_session_alone_of_a_kept_worktree_gives_no_word_and_keeps_it(shop: Bench):
    """Given a piece whose worktree a stop kept, closed without a merge, and the user's word that
    only the session goes
    When sessions runs `session end` with session
    Then it exits 0, having given no word, with the worktree and the branch kept"""
    worktree = stopped_piece(shop, herdr=True)
    before = len(calls(shop))
    assert _end(shop, True, "session") == (0, "", "")
    assert len(calls(shop)) == before
    assert os.path.isdir(worktree)
    assert branches(shop) == [BRANCH, "main"]
