"""The unit cases of sessions' `notice` subcommands, by which each turn's start and end in a
piece's session reaches GitHub's record of the piece and pair's conversation at once."""

from __future__ import annotations

import json
import os
import time
from typing import Any

import pytest
from outside_double import FOLDER
from private_bench import BRANCH, RECORD, REPOSITORY, SHOP, computer, on_github, record_of, records
from records.command import Outside
from sessions_bench import Bench, Waiting, bench, environ, git, hook_input, sessions, start


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    made = bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    start(made, herdr=False)
    return made


def _hooked(shop: Bench) -> dict[str, str]:
    """What Claude Code gives pair's hook: pair's data folder and its private repository."""
    return environ(shop, False, CLAUDE_PLUGIN_OPTION_REPOSITORY=REPOSITORY)


def _desktop(shop: Bench, github: str) -> Outside:
    return Outside(_hooked(shop), "desktop.local", github)


def _worktree(shop: Bench) -> str:
    return os.path.join(shop.data, "worktrees", "lovaizu", "shop", BRANCH)


def _keep(shop: Bench, github: str, event: str, **more: Any) -> tuple[int, str, str]:
    given = hook_input(event, _worktree(shop), **more)
    return sessions(_hooked(shop), "notice", "keep", given=given, github=github)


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


def test_a_turns_start_sends_that_the_piece_runs_and_keeps_a_notice(shop: Bench, github: str):
    """Given a piece that the desktop took, whose session runs there
    When a turn of its session starts, and Claude Code runs the notice hook with its input
    Then the hook exits 0 saying nothing, GitHub's record says the piece runs with something
    unpushed, and a wait gives the turn's start"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    assert _keep(shop, github, "UserPromptSubmit") == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=False)
    assert _wait(shop) == [{"repository": SHOP, "branch": BRANCH, "turn": "start"}]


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
    assert _wait(shop) == [
        {"repository": SHOP, "branch": BRANCH, "turn": "end", "waits": True, "message": "ready"}
    ]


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
    assert _wait(shop) == [
        {"repository": SHOP, "branch": BRANCH, "turn": "end", "waits": True, "message": "ready"}
    ]


def test_a_turns_end_with_background_work_in_flight_keeps_a_notice_that_it_doesnt_wait(
    shop: Bench, github: str
):
    """Given a piece whose session runs on the desktop
    When a turn of its session ends with a background subagent still running
    Then GitHub's record stays as it was, and a wait gives the turn's end, saying it doesn't wait
    on its user"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    running = [{"id": "a1", "type": "subagent", "status": "running", "description": "generator"}]
    assert _keep(shop, github, "Stop", background_tasks=running) == (0, "", "")
    assert on_github(github, RECORD) == record_of("desktop", waiting=False, pushed=True)
    assert _wait(shop) == [
        {"repository": SHOP, "branch": BRANCH, "turn": "end", "waits": False, "message": "ready"}
    ]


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
    assert _wait(shop) == [
        {
            "repository": SHOP,
            "branch": BRANCH,
            "turn": "end",
            "waits": True,
            "message": "ready",
            "trouble": f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop.",
        }
    ]


def test_a_turn_in_a_session_of_no_piece_keeps_nothing(shop: Bench, github: str, tmp_path: Any):
    """Given a session of Claude Code outside every piece's worktree, such as pair's own
    When a turn of it ends
    Then the hook exits 0 saying nothing, and no notice is kept"""
    given = hook_input("Stop", str(tmp_path))
    assert sessions(_hooked(shop), "notice", "keep", given=given, github=github) == (0, "", "")
    assert not os.path.exists(os.path.join(shop.data, "notices"))


def test_the_notice_hook_with_another_event_is_refused(shop: Bench, github: str):
    """Given Claude Code's input of an event other than a turn's start or end
    When the notice hook runs with it
    Then it exits 2 saying that it takes UserPromptSubmit or Stop alone"""
    given = hook_input("Stop", _worktree(shop), hook_event_name="SessionStart")
    assert sessions(_hooked(shop), "notice", "keep", given=given, github=github) == (
        2,
        "",
        (
            "sessions: notice keep takes Claude Code's input of UserPromptSubmit or Stop, not"
            " 'SessionStart': run it by pair's notice hook alone.\n"
        ),
    )


def test_wait_gives_each_notice_kept_in_the_order_they_came_and_once(shop: Bench, github: str):
    """Given a piece whose turn started and then ended, while no wait ran
    When pair's conversation runs `notice wait`
    Then it gives the start and then the end, a line each, and a wait after it gives neither"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    _keep(shop, github, "UserPromptSubmit")
    _keep(shop, github, "Stop", background_tasks=[{"id": "a1"}])
    assert [each["turn"] for each in _wait(shop)] == ["start", "end"]
    later = _waiting(shop)
    assert later.is_alive()
    _keep(shop, github, "Stop", background_tasks=[{"id": "a1"}])
    assert _notices(later) == [
        {"repository": SHOP, "branch": BRANCH, "turn": "end", "waits": False, "message": "ready"}
    ]


def test_wait_before_any_notice_gives_the_first_that_comes(shop: Bench, github: str):
    """Given pair's conversation on a computer where no session has kept a notice yet
    When it runs `notice wait`, and a turn of a piece's session then starts
    Then the wait gives that turn's start"""
    records(_desktop(shop, github), "piece", "take", SHOP, BRANCH)
    waiting = _waiting(shop)
    assert waiting.is_alive()
    _keep(shop, github, "UserPromptSubmit")
    assert _notices(waiting) == [{"repository": SHOP, "branch": BRANCH, "turn": "start"}]
