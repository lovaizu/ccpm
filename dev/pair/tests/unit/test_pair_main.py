"""The unit cases of each script's `__main__.py`, as python3 runs the script's folder."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from collections.abc import Mapping
from typing import Any

import pytest
from ci.command import USAGE as CI
from pair_files import SCRIPTS, TOP
from points.command import USAGE as POINTS
from records.command import USAGE as RECORDS
from sessions.command import USAGE as SESSIONS


def _run(
    script: str, *argv: str, given: str = "", environ: Mapping[str, str] | None = None
) -> tuple[int, str, str]:
    ran = subprocess.run(
        [sys.executable, os.path.join(SCRIPTS, script), *argv],
        cwd=TOP,
        input=given,
        env={**os.environ, **(environ or {})},
        capture_output=True,
        text=True,
        check=False,
    )
    return ran.returncode, ran.stdout, ran.stderr


@pytest.mark.parametrize(
    ("script", "usage"),
    [("records", RECORDS), ("sessions", SESSIONS), ("ci", CI), ("points", POINTS)],
)
def test_each_script_run_with_no_arguments_exits_2_with_its_usage(script: str, usage: str):
    """Given one of pair's scripts, records, sessions, ci, or points
    When python3 runs its folder from the repository's top with no arguments and nothing on stdin
    Then it exits 2, having written nothing on stdout and its command module's usage on stderr"""
    assert _run(script) == (2, "", usage)


def test_the_notice_hook_of_sessions_in_a_session_of_no_piece_exits_0_saying_nothing(
    tmp_path: Any,
):
    """Given sessions and the subcommand that its hook in hooks.json runs, notice keep, with the
    environment that Claude Code gives a plugin's hook
    When python3 runs its folder from the repository's top with that subcommand, and Claude Code's
    input of Stop from a session in no piece's worktree on stdin
    Then it exits 0, having written nothing on stdout or stderr, so that the turn ends"""
    environ = {"CLAUDE_PLUGIN_DATA": os.path.join(str(tmp_path), "data")}
    turn = {"hook_event_name": "Stop", "cwd": str(tmp_path), "last_assistant_message": "ready"}
    assert _run("sessions", "notice", "keep", given=json.dumps(turn), environ=environ) == (
        0,
        "",
        "",
    )


def test_the_guard_hook_of_records_lets_a_write_outside_the_private_repository_go_on(
    tmp_path: Any,
):
    """Given records and the subcommand that its hook in hooks.json runs, guard, with the
    environment that Claude Code gives a plugin's hook
    When python3 runs its folder from the repository's top with that subcommand, and Claude Code's
    input of PreToolUse for a Write outside the private repository on stdin
    Then it exits 0, having written nothing on stdout or stderr, so that the call goes on"""
    environ = {
        "CLAUDE_PLUGIN_DATA": os.path.join(str(tmp_path), "data"),
        "CLAUDE_PLUGIN_ROOT": os.path.join(TOP, "plugins", "pair"),
    }
    call = {
        "hook_event_name": "PreToolUse",
        "tool_name": "Write",
        "tool_input": {"file_path": os.path.join(str(tmp_path), "shop", "invoice.py")},
        "cwd": str(tmp_path),
    }
    assert _run("records", "guard", given=json.dumps(call), environ=environ) == (0, "", "")
