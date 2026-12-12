"""The unit cases of sessions' `session restart`, by which pair starts a piece's session anew at a
pause once its context runs large: rn's stop, a clear of its context, then rn's start, as its user
would give them, so that it goes on from where rn kept it."""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
from typing import Any

import pytest
from outside_double import FOLDER, PANE, SESSION_ID, SHORT_ID
from pair_files import SCRIPTS
from private_bench import BRANCH, SHOP, computer, records
from records.command import Outside
from sessions_bench import (
    WORD,
    Bench,
    Running,
    Waiting,
    bench,
    environ,
    git,
    hooked,
    keep,
    sessions,
    start,
    until,
)

STOP, CLEAR, START = "/rn:dn", "/clear", "/rn:up"


@pytest.fixture
def shop(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Bench:
    made = bench(str(tmp_path))
    monkeypatch.setenv("PATH", made.double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(FOLDER, made.double.folder)
    return made


def _started(shop: Bench, github: str, herdr: bool) -> str:
    """The piece taken by the desktop, with its session started there, and its worktree."""
    records(Outside(hooked(shop), "desktop.local", github), "piece", "take", SHOP, BRANCH)
    printed = start(shop, herdr=herdr)[1]
    return printed.strip()


def _restarting(shop: Bench, herdr: bool) -> Running:
    return Running(environ(shop, herdr), "session", "restart", SHOP, BRANCH)


def _words(shop: Bench) -> list[str]:
    """Each word given to the session as its user's own, in order: the last argument of each
    prompt of herdr's and each wake of claude's."""
    return [
        call["args"][-1]
        for call in shop.double.calls()
        if call["args"][:2] == ["agent", "prompt"] or call["args"][:1] in (["--bg"], ["--resume"])
    ]


def _given(shop: Bench, *words: str) -> None:
    until(lambda: _words(shop) == [WORD, *words])


def _turn(shop: Bench, github: str, worktree: str, **more: Any) -> None:
    """A turn of the session, from its start to its end, as Claude Code runs the notice hook."""
    keep(shop, github, "UserPromptSubmit", worktree)
    keep(shop, github, "Stop", worktree, **more)


def test_restart_with_herdr_gives_rn_stop_then_a_clear_then_rn_start_each_once_the_last_is_done(
    shop: Bench, github: str
):
    """Given a piece's session that herdr runs, waiting at its turn's end
    When sessions runs `session restart`, the turn of rn's stop ends, and the clear is made known
    Then it exits 0, having given the session's pane rn's stop, the clear once that turn ended,
    and rn's start once the clear was known"""
    worktree = _started(shop, github, herdr=True)
    restarting = _restarting(shop, herdr=True)
    _given(shop, STOP)
    _turn(shop, github, worktree)
    _given(shop, STOP, CLEAR)
    keep(shop, github, "SessionStart", worktree)
    assert restarting.given() == (0, "", "")
    assert [call["args"] for call in shop.double.calls()][-3:] == [
        ["agent", "prompt", PANE, STOP],
        ["agent", "prompt", PANE, CLEAR],
        ["agent", "prompt", PANE, START],
    ]


def test_restart_without_herdr_wakes_the_session_by_the_id_it_started_with_after_the_clear(
    shop: Bench, github: str
):
    """Given a background session waiting at its turn's end
    When sessions runs `session restart`, the turn of rn's stop ends, and the clear ends, leaving
    Claude Code's list saying that the session is idle and still working
    Then it exits 0, having woken the session with rn's stop, the clear, and rn's start, each by
    the session ID it started with"""
    worktree = _started(shop, github, herdr=False)
    before = len(shop.double.calls())
    restarting = _restarting(shop, herdr=False)
    _given(shop, STOP)
    _turn(shop, github, worktree)
    _given(shop, STOP, CLEAR)
    shop.double.answer("claude agents", "agents --json --all, once the clear ended")
    keep(shop, github, "SessionStart", worktree)
    assert restarting.given() == (0, "", "")
    woken = [
        ["agents", "--json", "--all"],
        ["stop", SHORT_ID],
        ["--resume", SESSION_ID, "--bg", "--"],
    ]
    assert [call["args"] for call in shop.double.calls()][before:] == [
        *woken[:2],
        [*woken[2], STOP],
        *woken[:2],
        [*woken[2], CLEAR],
        *woken[:2],
        [*woken[2], START],
    ]


def test_restart_without_herdr_gives_the_clear_only_once_the_turn_of_rn_stop_has_ended(
    shop: Bench, github: str
):
    """Given a background session whose turn of rn's stop ran its notice hook at its end, while
    Claude Code's list still says that its turn runs
    When the list says that the turn ended
    Then the restart gives the clear then, and none before"""
    worktree = _started(shop, github, herdr=False)
    restarting = _restarting(shop, herdr=False)
    _given(shop, STOP)
    shop.double.answer("claude agents", "agents --json --all, while the turn runs")
    _turn(shop, github, worktree)
    time.sleep(1)
    assert _words(shop) == [WORD, STOP]
    shop.double.answer("claude agents", "agents --json --all, once the turn ended")
    _given(shop, STOP, CLEAR)
    keep(shop, github, "SessionStart", worktree)
    assert restarting.given()[0] == 0


def test_restart_gives_the_clear_only_after_a_turns_end_that_waits(shop: Bench, github: str):
    """Given a restart that gave rn's stop
    When its turn ends with a background subagent still running, and then a turn ends with nothing
    in flight
    Then the restart gives the clear only after the second end"""
    worktree = _started(shop, github, herdr=True)
    restarting = _restarting(shop, herdr=True)
    _given(shop, STOP)
    running = [{"id": "a1", "type": "subagent", "status": "running", "description": "generator"}]
    _turn(shop, github, worktree, background_tasks=running)
    time.sleep(1)
    assert _words(shop) == [WORD, STOP]
    keep(shop, github, "Stop", worktree)
    _given(shop, STOP, CLEAR)
    keep(shop, github, "SessionStart", worktree)
    assert restarting.given()[0] == 0


def test_restart_keeps_the_notices_of_its_turns_and_the_clear_from_pair(shop: Bench, github: str):
    """Given pair's conversation that runs `notice wait`, and a restart that ended
    When the turn of rn's start begins
    Then the wait gives that turn's start alone, and nothing of rn's stop or the clear"""
    worktree = _started(shop, github, herdr=True)
    restarting = _restarting(shop, herdr=True)
    _given(shop, STOP)
    _turn(shop, github, worktree)
    _given(shop, STOP, CLEAR)
    keep(shop, github, "SessionStart", worktree)
    restarting.given()
    keep(shop, github, "UserPromptSubmit", worktree)
    assert Waiting(environ(shop, True)).given()[1] == (
        f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "turn": "start"}}\n'
    )


def test_restart_whose_rn_stop_another_computer_refused_ends_and_gives_pair_the_trouble(
    shop: Bench, github: str, tmp_path: Any
):
    """Given a restart that gave rn's stop to the desktop's session, which waited with all it made
    pushed, so that the laptop took the piece meanwhile
    When the notice hook blocks that prompt with records' words
    Then the restart exits 2 with them, giving nothing more, and a wait gives the turn's start with
    them after the end that the restart began at"""
    worktree = _started(shop, github, herdr=True)
    git(worktree, "push", "--quiet", "--set-upstream", "origin", BRANCH)
    keep(shop, github, "Stop", worktree)
    restarting = _restarting(shop, herdr=True)
    _given(shop, STOP)
    records(computer(github, str(tmp_path), "laptop"), "piece", "take", SHOP, BRANCH)
    keep(shop, github, "UserPromptSubmit", worktree)
    refused = f"records: {SHOP} {BRANCH} runs on laptop, not on this computer, desktop."
    assert restarting.given() == (
        2,
        "",
        f"sessions: the session of {SHOP} {BRANCH} didn't start anew: {refused}\n",
    )
    assert _words(shop) == [WORD, STOP]
    assert Waiting(environ(shop, True)).given()[1].splitlines()[1:] == [
        f'{{"repository": "{SHOP}", "branch": "{BRANCH}", "turn": "start", "trouble": "{refused}"}}'
    ]


def test_say_while_a_restart_runs_is_refused(shop: Bench, github: str):
    """Given a restart that gave rn's stop, whose turn runs
    When sessions runs `session say`
    Then it exits 1 saying to give the word once rn's start reaches the session, and gives
    nothing"""
    worktree = _started(shop, github, herdr=True)
    restarting = _restarting(shop, herdr=True)
    _given(shop, STOP)
    assert sessions(environ(shop, True), "session", "say", SHOP, BRANCH, given="1") == (
        1,
        "",
        (
            f"sessions: the session of {SHOP} {BRANCH} starts anew: give the word once rn's start"
            " reaches it, as the notice of that turn tells.\n"
        ),
    )
    assert _words(shop) == [WORD, STOP]
    _turn(shop, github, worktree)
    _given(shop, STOP, CLEAR)
    keep(shop, github, "SessionStart", worktree)
    assert restarting.given()[0] == 0


def test_a_restart_cut_short_leaves_each_later_notice_of_the_piece_to_pair(
    shop: Bench, github: str
):
    """Given a restart that gave rn's stop and then ended before its end, as when pair's
    conversation closes
    When a turn of the session ends
    Then a wait gives that turn's end"""
    worktree = _started(shop, github, herdr=True)
    script = [sys.executable, os.path.join(SCRIPTS, "sessions"), "session", "restart", SHOP, BRANCH]
    cut = subprocess.Popen(script, env={**os.environ, **environ(shop, True)})
    _given(shop, STOP)
    cut.send_signal(signal.SIGKILL)
    cut.wait()
    keep(shop, github, "Stop", worktree)
    assert '"turn": "end"' in Waiting(environ(shop, True)).given()[1]
