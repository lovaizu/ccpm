"""The cases of sessions/isolation.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_flags_runs_no_argument() -> None:
    r"""Given no argument.
    When flags runs.
    Then it gives ("--settings", SETTINGS), and SETTINGS read as JSON denies "SendMessage" and
        "ListAgents" under permissions and nothing else.
    """
    pytest.skip("TODO(rn@ccpm): fill flags_runs_no_argument")
