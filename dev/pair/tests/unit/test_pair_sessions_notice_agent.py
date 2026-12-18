"""The cases of sessions/notice_agent.py and of the `notice-agent` subcommands that run it, each
with its Given, When, and Then."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
import sessions as sessions_package
from outside_double import SESSION_ID, SHORT_ID
from sessions.isolation import flags
from sessions_bench import SUBAGENT_RUNNING, Bench, bench, calls, environ, keep, sessions

NOTICES = '{"id":"1"}\n{"id":"2"}'
LATER = '{"id":"3"}'
PAIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(sessions_package.__file__))))


def _word_of(shop: Bench, notices: str) -> str:
    return f"pair's folder: {PAIR}\ndata folder: {shop.data}\n{notices}"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    return bench(str(tmp_path), monkeypatch)


def _give(shop: Bench, word: str = NOTICES) -> tuple[int, str, str]:
    return sessions(environ(shop, False), "notice-agent", "give", shop.checkout, given=word)


def _turn(shop: Bench) -> dict[str, Any]:
    code, printed, _ = sessions(environ(shop, False), "notice-agent", "turn")
    assert code == 0
    return json.loads(printed)


def _record(shop: Bench) -> dict[str, Any]:
    with open(os.path.join(shop.data, "notice-agent.json"), encoding="utf-8") as f:
        return json.load(f)


def _ended(shop: Bench, github: str, **more: Any) -> None:
    """The notice hook at the end of a turn of the notice agent's session."""
    given = {"session_id": SESSION_ID, **more}
    keep(shop, github, "Stop", shop.checkout, **given)


def test_the_first_give_starts_the_notice_agent_as_a_background_session(shop: Bench):
    """Given no session of the notice agent
    When sessions runs `notice-agent give` with two notices
    Then it exits 0 printing started, having started claude in the folder as pair's notice agent
    in the background, that asks nothing and cannot message the conversation, with the word after
    -- naming pair's folder and the data folder, then the notices, and has recorded the session as
    running"""
    assert _give(shop) == (0, "started\n", "")
    started = shop.double.calls()[0]
    args = started["args"]
    assert args[:5] == ["--bg", "--agent", "pair:notice-agent", "--name", "pair notice-agent"]
    assert args[5:] == [
        "--permission-mode",
        "bypassPermissions",
        *flags(),
        "--",
        _word_of(shop, NOTICES),
    ]
    assert started["cwd"] == os.path.realpath(shop.checkout)
    assert _record(shop) == {
        "id": SHORT_ID,
        "session": SESSION_ID,
        "folder": os.path.abspath(shop.checkout),
        "isRunning": True,
        "ends": 0,
    }


def test_a_give_once_the_turn_ended_stops_the_session_and_resumes_it_with_the_word(
    shop: Bench, github: str
):
    """Given a notice agent whose turn ended
    When sessions runs `notice-agent give` with a notice
    Then it exits 0 printing woken, having stopped the session and resumed it in the background
    with the same two folders and the notice, and has recorded the session as running"""
    _give(shop)
    _ended(shop, github)
    assert _give(shop, LATER) == (0, "woken\n", "")
    assert calls(shop)[-2:] == [
        ("claude", ["stop", SHORT_ID]),
        ("claude", ["--resume", SESSION_ID, "--bg", "--", _word_of(shop, LATER)]),
    ]
    assert _record(shop)["isRunning"] is True


def test_a_give_while_the_turn_runs_is_refused_and_changes_nothing(shop: Bench):
    """Given a notice agent whose turn runs
    When sessions runs `notice-agent give`
    Then it exits 1 saying to give again once the turn has ended, and stops and resumes nothing"""
    _give(shop)
    before = _record(shop)
    assert _give(shop, LATER) == (
        1,
        "",
        (
            "sessions: the notice agent's turn runs: give again once `notice-agent turn` says"
            " ended.\n"
        ),
    )
    assert _record(shop) == before
    assert [args[0] for _, args in calls(shop) if args[0] != "agents"] == ["--bg"]


def test_a_give_that_finds_the_session_gone_starts_a_new_one_and_goes_on_counting_the_ends(
    shop: Bench, github: str
):
    """Given a record of a session that Claude Code's list no longer has, after one end
    When sessions runs `notice-agent give`
    Then it exits 0 printing started, having started a new session, whose record counts on from
    the one end"""
    _give(shop)
    _ended(shop, github)
    gone = {**_record(shop), "id": "0000dead"}
    with open(os.path.join(shop.data, "notice-agent.json"), "w", encoding="utf-8") as f:
        json.dump(gone, f)
    assert _give(shop, LATER) == (0, "started\n", "")
    assert [call for call in calls(shop) if "--bg" in call[1]][-1][1][-1] == _word_of(shop, LATER)
    assert (_record(shop)["id"], _record(shop)["ends"]) == (SHORT_ID, 1)


def test_a_give_with_no_word_is_refused(shop: Bench):
    """Given no word on stdin
    When sessions runs `notice-agent give`
    Then it exits 1 saying that the word is empty, and starts nothing"""
    assert _give(shop, "\n") == (
        1,
        "",
        "sessions: the word on stdin is empty: give it in a here-document, as <<'EOF'.\n",
    )
    assert shop.double.calls() == []


def test_a_give_that_claude_refuses_exits_2_and_records_nothing(shop: Bench):
    """Given a folder that Claude Code doesn't trust yet
    When sessions runs `notice-agent give`
    Then it exits 2 with what Claude Code said, and keeps no record of a session"""
    shop.double.answer("claude --bg", "--bg, in a repository not yet trusted")
    code, printed, said = _give(shop)
    assert (code, printed) == (2, "")
    assert said.startswith("sessions: Claude Code didn't start the notice agent: ")
    assert not os.path.exists(os.path.join(shop.data, "notice-agent.json"))


def test_the_end_of_the_turn_is_recorded_and_keeps_no_notice(shop: Bench, github: str):
    """Given a notice agent whose turn runs
    When its turn ends with no work in flight
    Then the record holds the session as not running and one end, and the ledger
    holds no notice of it, so that no end comes back"""
    _give(shop)
    _ended(shop, github)
    held = _record(shop)
    assert (held["isRunning"], held["ends"]) == (False, 1)
    assert sessions(environ(shop, False), "notice", "list") == (0, "", "")
    assert not os.path.exists(os.path.join(shop.data, "notices", "kept"))


def test_the_end_of_a_turn_with_work_in_flight_is_no_end(shop: Bench, github: str):
    """Given a notice agent whose turn runs
    When its turn ends with a background subagent running
    Then the record still holds it as running, with no end"""
    _give(shop)
    _ended(shop, github, background_tasks=SUBAGENT_RUNNING)
    held = _record(shop)
    assert (held["isRunning"], held["ends"]) == (True, 0)


def test_the_end_of_another_session_s_turn_changes_nothing_of_the_notice_agent(
    shop: Bench, github: str
):
    """Given a notice agent whose turn runs
    When the hook runs at the end of a turn of a session that is not the notice agent's
    Then the record is as it was"""
    _give(shop)
    before = _record(shop)
    keep(shop, github, "Stop", shop.checkout, session_id="another-session")
    assert _record(shop) == before


def test_turn_with_no_session_says_none(shop: Bench):
    """Given no session of the notice agent
    When sessions runs `notice-agent turn`
    Then it prints state none, no end, and no text"""
    assert _turn(shop) == {"state": "none", "ends": 0}


def test_turn_while_the_turn_runs_says_running(shop: Bench):
    """Given a notice agent that was given a word
    When sessions runs `notice-agent turn`
    Then it prints state running"""
    _give(shop)
    assert _turn(shop) == {"state": "running", "ends": 0}


def test_turn_once_the_turn_ended_says_ended_with_the_end_and_the_text(shop: Bench, github: str):
    """Given a notice agent whose turn ended
    When sessions runs `notice-agent turn`
    Then it prints state ended, one end, and the last text"""
    _give(shop)
    _ended(shop, github)
    assert _turn(shop) == {"state": "ended", "ends": 1}


def test_turn_of_a_session_that_claude_code_no_longer_lists_says_gone(shop: Bench):
    """Given a record of a session that Claude Code's list no longer has
    When sessions runs `notice-agent turn`
    Then it prints state gone"""
    _give(shop)
    shop.double.answer("claude agents", "agents --json --all, with no background session")
    assert _turn(shop)["state"] == "gone"


def test_stop_removes_the_session_and_the_record(shop: Bench):
    """Given a notice agent that runs
    When sessions runs `notice-agent stop`
    Then it exits 0, having stopped the session and taken it off Claude Code's list, and the
    record is gone"""
    _give(shop)
    assert sessions(environ(shop, False), "notice-agent", "stop") == (0, "", "")
    assert calls(shop)[-2:] == [("claude", ["stop", SHORT_ID]), ("claude", ["rm", SHORT_ID])]
    assert _turn(shop)["state"] == "none"


def test_stop_with_no_session_does_nothing(shop: Bench):
    """Given no session of the notice agent
    When sessions runs `notice-agent stop`
    Then it exits 0 and calls claude for nothing"""
    assert sessions(environ(shop, False), "notice-agent", "stop") == (0, "", "")
    assert shop.double.calls() == []


def test_the_start_of_a_turn_of_the_notice_agent_changes_nothing(shop: Bench, github: str):
    """Given a notice agent whose turn ended
    When the hook runs at the start of a turn of its session, as the word that wakes it comes
    Then the record is as it was, and the ledger holds no notice"""
    _give(shop)
    _ended(shop, github)
    before = _record(shop)
    keep(shop, github, "UserPromptSubmit", shop.checkout, session_id=SESSION_ID)
    assert _record(shop) == before
    assert sessions(environ(shop, False), "notice", "list") == (0, "", "")
