from __future__ import annotations

import json
import os
from typing import Any

from private_bench import BRANCH, LATER, computer, records, unreachable
from sessions_bench import (
    Bench,
    herdr_worktree,
    hook_input,
    run_piece,
    sessions,
    stopped_piece,
    text,
)


def test_renew_in_a_piece_s_session_gives_the_piece_s_text_as_context(shop: Bench):
    """Given a piece's session that herdr runs, whose context Claude Code cleared
    When the knowledge hook runs `session renew` with Claude Code's input of SessionStart, from a
    folder in the session's worktree
    Then it exits 0 printing Claude Code's form of a hook's answer that adds the piece's text to
    the session's context"""
    run_piece(shop, herdr=True)
    folder = os.path.join(herdr_worktree(shop, BRANCH), "docs")
    os.makedirs(folder)
    renewed = {"hookEventName": "SessionStart", "additionalContext": text(shop)}
    assert sessions(shop, True, "session", "renew", given=hook_input(folder)) == (
        0,
        json.dumps({"hookSpecificOutput": renewed}) + "\n",
        "",
    )


def test_renew_gives_what_another_computer_kept_since_the_session_started(shop: Bench):
    """Given a piece's session that herdr runs on the desktop, and a laptop where the user kept
    other values since the session started
    When the knowledge hook runs `session renew` in the session
    Then it exits 0 giving the piece's text with the values that the laptop kept"""
    run_piece(shop, herdr=True)
    started = text(shop)
    laptop = computer(shop.github, shop.folder, "laptop")
    records(laptop, "knowledge", "keep", given=LATER)
    renewed = {
        "hookEventName": "SessionStart",
        "additionalContext": started.replace("- 推測せず事実ベースで判断する\n", ""),
    }
    hook = hook_input(herdr_worktree(shop, BRANCH))
    assert sessions(shop, True, "session", "renew", given=hook) == (
        0,
        json.dumps({"hookSpecificOutput": renewed}) + "\n",
        "",
    )


def test_renew_out_of_github_s_reach_gives_the_text_that_the_clone_holds(shop: Bench):
    """Given a piece's session that herdr runs, and GitHub out of the computer's reach
    When the knowledge hook runs `session renew` in the session
    Then it exits 0 giving the piece's text as the clone holds it, so that the session goes on"""
    run_piece(shop, herdr=True)
    renewed = {"hookEventName": "SessionStart", "additionalContext": text(shop)}
    with unreachable(shop.github):
        renewal = sessions(
            shop, True, "session", "renew", given=hook_input(herdr_worktree(shop, BRANCH))
        )
    assert renewal == (0, json.dumps({"hookSpecificOutput": renewed}) + "\n", "")


def test_renew_in_a_session_of_no_piece_adds_nothing(shop: Bench, tmp_path: Any):
    """Given a piece's session that herdr runs, and a conversation in another folder, such as dog's
    own
    When the knowledge hook runs `session renew` there
    Then it exits 0 printing nothing, so that the conversation goes on as it was"""
    run_piece(shop, herdr=True)
    assert sessions(shop, True, "session", "renew", given=hook_input(str(tmp_path))) == (0, "", "")


def test_renew_in_a_worktree_that_a_stop_kept_adds_nothing(shop: Bench):
    """Given a piece whose worktree a stop kept, with no session of the piece in it
    When the knowledge hook runs `session renew` there
    Then it exits 0 printing nothing, as no conversation in it is the piece's session"""
    worktree = stopped_piece(shop, herdr=True)
    assert sessions(shop, True, "session", "renew", given=hook_input(worktree)) == (0, "", "")
