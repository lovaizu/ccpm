"""The unit cases of sessions' `role` subcommands and of the notice hook in a role's session, by
which pair runs its CI agent and its evaluator apart from its conversation, and hears of each only
once it ends with its result."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
from outside_double import SESSION_ID, SHORT_ID
from sessions.isolation import flags
from sessions_bench import SUBAGENT_RUNNING, Bench, Waiting, bench, environ, keep, sessions

PROMPT = "Mend the failure of lovaizu/shop#12."
RESULT = "mended\n/tmp/pair-ci-agent-1.json"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)


def _start(shop: Bench, role: str = "ci-agent") -> tuple[int, str, str]:
    return sessions(
        environ(shop, False),
        "role",
        "start",
        role,
        shop.checkout,
        "lovaizu/shop",
        "feat-x",
        given=PROMPT,
    )


def _role_ended(shop: Bench, github: str, **more: Any) -> None:
    """The notice hook at the end of a turn of the role's session, in the user's checkout."""
    given = {"session_id": SESSION_ID, "last_assistant_message": RESULT, **more}
    keep(shop, github, "Stop", shop.checkout, **given)


def test_start_runs_the_role_as_a_background_session_with_its_word(shop: Bench):
    """Given the user's checkout of lovaizu/shop
    When sessions runs `role start ci-agent` there with the role's word
    Then it exits 0 printing the session's ID, having started claude in the checkout as pair's
    CI agent in the background, with the word after --"""
    assert _start(shop) == (0, f"{SESSION_ID}\n", "")
    started = shop.double.calls()[0]
    assert started["args"] == [
        "--bg",
        "--agent",
        "pair:ci-agent",
        "--name",
        "pair ci-agent",
        *flags(),
        "--",
        PROMPT,
    ]
    assert started["cwd"] == os.path.realpath(shop.checkout)


def test_start_refuses_a_role_that_pair_hasn_t(shop: Bench):
    """Given the user's checkout
    When sessions runs `role start generator` there
    Then it exits 1 naming the roles that pair has, and starts nothing"""
    assert _start(shop, "generator") == (
        1,
        "",
        "sessions: 'generator' isn't a role of pair's: give one of ci-agent, evaluator.\n",
    )
    assert shop.double.calls() == []


def test_start_that_claude_refuses_exits_2_with_what_claude_said(shop: Bench):
    """Given a checkout that Claude Code doesn't trust yet
    When sessions runs `role start evaluator` there
    Then it exits 2 with what Claude Code said"""
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    code, printed, said = _start(shop, "evaluator")
    assert (code, printed) == (2, "")
    assert said.startswith("sessions: Claude Code didn't start the evaluator: ")


def test_the_end_of_the_role_s_last_turn_reaches_pair_with_its_result(shop: Bench, github: str):
    """Given a CI agent started by `role start`
    When its turn ends with no work of its own in flight
    Then pair's wait gets one notice naming the role, the piece it was started for, its session,
    and its last message"""
    _start(shop)
    _role_ended(shop, github)
    taken = Waiting(environ(shop, False)).given()
    assert taken == (
        0,
        json.dumps(
            {
                "role": "ci-agent",
                "repository": "lovaizu/shop",
                "branch": "feat-x",
                "session": SESSION_ID,
                "message": RESULT,
            }
        )
        + "\n",
        "",
    )


def test_a_role_s_turn_that_ends_to_wait_on_its_own_work_tells_pair_nothing(
    shop: Bench, github: str
):
    """Given a CI agent started by `role start`, whose turn starts
    When the turn ends with a background task of its own still running
    Then pair's wait gets no notice of it"""
    _start(shop)
    keep(shop, github, "UserPromptSubmit", shop.checkout, session_id=SESSION_ID)
    _role_ended(shop, github, background_tasks=SUBAGENT_RUNNING)
    assert not os.path.isdir(os.path.join(shop.data, "notices")) or not os.listdir(
        os.path.join(shop.data, "notices")
    )


def test_stop_takes_the_role_s_session_off_claude_code_s_list(shop: Bench, github: str):
    """Given a CI agent whose result has come
    When sessions runs `role stop` with its session
    Then it exits 0, having stopped and removed the session, and a later turn's end of that
    session tells pair nothing"""
    _start(shop)
    assert sessions(environ(shop, False), "role", "stop", SESSION_ID) == (0, "", "")
    assert [call["args"] for call in shop.double.calls()][-2:] == [
        ["stop", SHORT_ID],
        ["rm", SHORT_ID],
    ]
    _role_ended(shop, github)
    assert not os.path.isdir(os.path.join(shop.data, "notices")) or not os.listdir(
        os.path.join(shop.data, "notices")
    )


def test_stop_of_a_session_claude_code_no_longer_has_only_forgets_it(shop: Bench):
    """Given a CI agent whose session the user removed in agent view
    When sessions runs `role stop` with its session
    Then it exits 0 without asking claude to stop it"""
    _start(shop)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert sessions(environ(shop, False), "role", "stop", SESSION_ID) == (0, "", "")
    assert [call["args"][0] for call in shop.double.calls()][-1] == "agents"


def test_stop_of_an_id_that_no_role_has_is_refused(shop: Bench):
    """Given no role started
    When sessions runs `role stop` with a session
    Then it exits 1 saying no role runs as it"""
    assert sessions(environ(shop, False), "role", "stop", SESSION_ID) == (
        1,
        "",
        f"sessions: no role of pair's runs as {SESSION_ID} on this computer.\n",
    )


def test_stop_that_claude_can_t_make_exits_2_with_what_claude_said(shop: Bench):
    """Given a CI agent whose session Claude Code still lists
    When sessions runs `role stop` and claude's stop of it fails
    Then it exits 2 with what Claude Code said"""
    _start(shop)
    shop.double.answer("claude stop", "stop, of a session that isn't there")
    code, printed, said = sessions(environ(shop, False), "role", "stop", SESSION_ID)
    assert (code, printed) == (2, "")
    assert said.startswith(f"sessions: claude stop failed for the role's session {SHORT_ID}: ")
