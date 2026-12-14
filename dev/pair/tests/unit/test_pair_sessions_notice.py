"""The unit cases of sessions' `notice` subcommands, by which each turn's start and end in a
piece's session reaches GitHub's record of the piece, and pair's conversation where it acts on
it."""

from __future__ import annotations

import json
import os
import time
from typing import Any

import pytest
from outside_double import FOLDER
from private_bench import BRANCH, RECORD, SHOP, computer, on_github, record_of, records
from records.command import Outside
from sessions_bench import (
    RECORDED_TOKENS,
    Bench,
    Waiting,
    bench,
    ended,
    environ,
    git,
    hook_input,
    hooked,
    keep,
    sessions,
    start,
    transcript,
)


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    made = bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    start(made, herdr=False)
    return made


def _desktop(shop: Bench, github: str) -> Outside:
    return Outside(hooked(shop), "desktop.local", github)


def _worktree(shop: Bench) -> str:
    return os.path.join(shop.data, "worktrees", "lovaizu", "shop", BRANCH)


def _keep(shop: Bench, github: str, event: str, **more: Any) -> tuple[int, str, str]:
    return keep(shop, github, event, _worktree(shop), **more)


def _wait(shop: Bench) -> list[dict[str, Any]]:
    return _notices(Waiting(environ(shop, False)))


def _notices(waiting: Waiting) -> list[dict[str, Any]]:
    code, printed, said = waiting.given()
    assert (code, said) == (0, "")
    return [json.loads(line) for line in printed.splitlines()]


def _waiting(shop: Bench) -> Waiting:
    """A wait that pair's conversation started before the case goes on."""
    waiting = Waiting(environ(shop, False))
    time.sleep(0.5)
    return waiting


def _pushed(shop: Bench) -> None:
    git(_worktree(shop), "push", "--quiet", "--set-upstream", "origin", BRANCH)


def test_a_turns_start_sends_that_the_piece_runs_and_keeps_no_notice(shop: Bench, github: str):
    """Given a piece that the desktop took, whose session runs there
    When a turn of its session starts, and Claude Code runs the notice hook with its input
    Then the hook exits 0 saying nothing, GitHub's record says the piece runs with something
    unpushed, and a wait gives nothing of the turn's start, only the turn's end that follows"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    assert _keep(shop, github, "UserPromptSubmit") == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=False)
    _keep(shop, github, "Stop")
    assert _wait(shop) == [ended(waits=True)]


def test_a_turns_start_that_github_refuses_blocks_the_prompt_and_keeps_why(
    shop: Bench, github: str, tmp_path: Any
):
    """Given a piece that the laptop took, whose old session still runs on the desktop
    When a turn of the desktop's session starts
    Then the hook blocks the prompt with records' words, and a wait gives the turn's start with
    them"""
    laptop = computer(github, str(tmp_path), "laptop")
    records(laptop, "piece", "take", SHOP, BRANCH)
    refused = f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop."
    assert _keep(shop, github, "UserPromptSubmit") == (
        0,
        json.dumps({"decision": "block", "reason": refused}) + "\n",
        "",
    )
    assert _wait(shop) == [
        {"repository": SHOP, "branch": BRANCH, "turn": "start", "trouble": refused}
    ]


def test_a_turns_end_with_all_pushed_records_that_the_piece_waits_with_all_pushed(
    shop: Bench, github: str
):
    """Given a piece whose session runs on the desktop, with all it made pushed
    When a turn of its session ends with nothing in flight
    Then the hook exits 0 saying nothing, GitHub's record says the piece waits on its user with all
    it made pushed, and a wait gives the turn's end with the session's last message"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    _pushed(shop)
    assert _keep(shop, github, "Stop") == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=True, pushed=True)
    assert _wait(shop) == [ended(waits=True)]


def test_a_turns_end_with_a_change_not_committed_records_that_the_piece_waits_unpushed(
    shop: Bench, github: str
):
    """Given a piece whose session runs on the desktop, its worktree holding a change not
    committed
    When a turn of its session ends with nothing in flight
    Then the hook exits 0 saying nothing, GitHub's record says the piece waits on its user with
    something unpushed, and a wait gives the turn's end with the session's last message"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    _pushed(shop)
    with open(os.path.join(_worktree(shop), "invoice.py"), "w", encoding="utf-8") as f:
        f.write("print('invoice')\n")
    assert _keep(shop, github, "Stop") == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=True, pushed=False)
    assert _wait(shop) == [ended(waits=True)]


def test_a_turns_end_with_background_work_in_flight_keeps_no_notice(shop: Bench, github: str):
    """Given a piece whose session runs on the desktop
    When a turn of its session ends with a background subagent still running
    Then the hook exits 0 saying nothing, GitHub's record stays as it was, and a wait gives nothing
    of that end, only the turn's end with nothing in flight that follows"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    running = [{"id": "a1", "type": "subagent", "status": "running", "description": "generator"}]
    assert _keep(shop, github, "Stop", background_tasks=running) == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)
    _keep(shop, github, "Stop")
    assert _wait(shop) == [ended(waits=True)]


def test_a_turns_end_that_records_refuses_keeps_a_notice_of_why(
    shop: Bench, github: str, tmp_path: Any
):
    """Given a piece that the laptop took, whose old session still runs on the desktop
    When a turn of the desktop's session ends with nothing in flight
    Then the hook exits 0, so that the turn ends, and a wait gives the turn's end with records'
    words"""
    laptop = computer(github, str(tmp_path), "laptop")
    records(laptop, "piece", "take", SHOP, BRANCH)
    assert _keep(shop, github, "Stop") == (0, "", "")
    refused = f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop."
    assert _wait(shop) == [{**ended(waits=True), "trouble": refused}]


def test_a_turn_in_a_session_of_no_piece_keeps_nothing(shop: Bench, github: str, tmp_path: Any):
    """Given a session of Claude Code outside every piece's worktree, such as pair's own
    When a turn of it ends
    Then the hook exits 0 saying nothing, and no notice is kept"""
    given = hook_input("Stop", str(tmp_path))
    assert sessions(hooked(shop), "notice", "keep", given=given, github=github) == (0, "", "")
    assert not os.path.exists(os.path.join(shop.data, "notices"))


def test_a_turns_end_whose_last_reply_used_300000_tokens_tells_that_its_context_isnt_large(
    shop: Bench, github: str
):
    """Given a piece's session whose last reply used 300000 tokens of context, the line itself
    When a turn of its session ends
    Then a wait gives the turn's end with 300000 tokens, not large"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    used = transcript(shop, "at-the-line.jsonl", _reply(300000))
    _keep(shop, github, "Stop", transcript_path=used)
    assert _context(_wait(shop)) == [(300000, False)]


def test_a_turns_end_whose_last_reply_used_past_300000_tokens_tells_that_its_context_is_large(
    shop: Bench, github: str
):
    """Given a piece's session whose last reply used 300001 tokens of context
    When a turn of its session ends
    Then a wait gives the turn's end with 300001 tokens, large"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    used = transcript(shop, "past-the-line.jsonl", _reply(300001))
    _keep(shop, github, "Stop", transcript_path=used)
    assert _context(_wait(shop)) == [(300001, True)]


def test_a_turns_end_tells_the_context_of_the_last_reply_not_of_an_earlier_one(
    shop: Bench, github: str
):
    """Given a piece's session whose earlier reply used 400000 tokens, and its last one as recorded,
    as after Claude Code compacted its context
    When a turn of its session ends
    Then a wait gives the turn's end with the last reply's tokens, not large"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    used = transcript(shop, "compacted.jsonl", _reply(400000), {})
    _keep(shop, github, "Stop", transcript_path=used)
    assert _context(_wait(shop)) == [(RECORDED_TOKENS, False)]


def _reply(tokens: int) -> dict[str, int]:
    """A reply's use of the context, all of it read from the cache."""
    return {
        "input_tokens": 0,
        "cache_creation_input_tokens": 0,
        "cache_read_input_tokens": tokens,
        "output_tokens": 0,
    }


def _context(notices: list[dict[str, Any]]) -> list[tuple[int, bool]]:
    return [(each["context_tokens"], each["large"]) for each in notices]


def test_a_clear_of_a_pieces_session_keeps_no_notice(shop: Bench, github: str):
    """Given a piece whose session runs on the desktop
    When its context is cleared, and Claude Code runs the notice hook as the new conversation starts
    Then the hook exits 0 saying nothing, and a wait gives nothing of the clear, only the turn's end
    that follows"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    assert _keep(shop, github, "SessionStart") == (0, "", "")
    _keep(shop, github, "Stop")
    assert _wait(shop) == [ended(waits=True)]


def test_the_notice_hook_with_another_event_is_refused(shop: Bench, github: str):
    """Given Claude Code's input of an event other than a turn's start or end or a clear, such as
    the start of a conversation that resumes
    When the notice hook runs with it
    Then it exits 2 saying that it takes UserPromptSubmit, Stop, or SessionStart of a clear alone"""
    given = hook_input("SessionStart", _worktree(shop), source="resume")
    assert sessions(hooked(shop), "notice", "keep", given=given, github=github) == (
        2,
        "",
        (
            "sessions: notice keep takes Claude Code's input of UserPromptSubmit, Stop, or"
            " SessionStart of a clear, not SessionStart of a resume: run it by pair's notice hook"
            " alone.\n"
        ),
    )


def test_wait_gives_each_notice_kept_in_the_order_they_came_and_once(
    shop: Bench, github: str, tmp_path: Any
):
    """Given a piece that the laptop took, whose old session on the desktop started a turn and
    then ended it, each with records' words, while no wait ran
    When pair's conversation runs `notice wait`
    Then it gives the start and then the end, a line each, and a wait after it gives neither"""
    records(computer(github, str(tmp_path), "laptop"), "piece", "take", SHOP, BRANCH)
    _keep(shop, github, "UserPromptSubmit")
    _keep(shop, github, "Stop")
    assert [each["turn"] for each in _wait(shop)] == ["start", "end"]
    later = _waiting(shop)
    assert later.is_alive()
    _keep(shop, github, "Stop")
    refused = f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop."
    assert _notices(later) == [{**ended(waits=True), "trouble": refused}]


def test_wait_goes_on_past_each_turn_that_needs_nothing_until_a_turn_that_waits(
    shop: Bench, github: str
):
    """Given pair's conversation on a computer where no session has kept a notice yet
    When it runs `notice wait`, and a piece's session then starts a turn, ends it with a background
    subagent still running, has its context cleared, and ends a turn with nothing in flight
    Then the wait gives that last turn's end alone"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    waiting = _waiting(shop)
    assert waiting.is_alive()
    _keep(shop, github, "UserPromptSubmit")
    _keep(shop, github, "Stop", background_tasks=[{"id": "a1"}])
    _keep(shop, github, "SessionStart")
    _keep(shop, github, "Stop")
    assert _notices(waiting) == [ended(waits=True)]
