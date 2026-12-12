"""The unit cases of each script's `__main__.py`, as python3 runs the script's folder."""

from __future__ import annotations

import os
import subprocess
import sys

import pytest
from pair_files import SCRIPTS, TOP
from records.command import USAGE as RECORDS
from sessions.command import USAGE as SESSIONS


def _run(script: str, *argv: str) -> tuple[int, str, str]:
    ran = subprocess.run(
        [sys.executable, os.path.join(SCRIPTS, script), *argv],
        cwd=TOP,
        stdin=subprocess.DEVNULL,
        capture_output=True,
        text=True,
        check=False,
    )
    return ran.returncode, ran.stdout, ran.stderr


@pytest.mark.parametrize(("script", "usage"), [("records", RECORDS), ("sessions", SESSIONS)])
def test_each_script_run_with_no_arguments_exits_2_with_its_usage(script: str, usage: str):
    """Given one of pair's scripts, records or sessions
    When python3 runs its folder from the repository's top with no arguments and nothing on stdin
    Then it exits 2, having written nothing on stdout and its command module's usage on stderr"""
    assert _run(script) == (2, "", usage)


@pytest.mark.parametrize(("script", "hook"), [("records", "guard"), ("sessions", "notice")])
def test_each_hook_of_a_script_exits_0_saying_nothing(script: str, hook: str):
    """Given one of pair's scripts and the subcommand that its hook in hooks.json runs: records
    guard, or sessions notice
    When python3 runs its folder from the repository's top with that subcommand and nothing on
    stdin
    Then it exits 0, having written nothing on stdout or stderr, so that the call goes on"""
    assert _run(script, hook) == (0, "", "")
