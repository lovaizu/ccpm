"""The cases of sessions/isolation.py, each with its Given, When, and Then."""

from __future__ import annotations

import json

from sessions import isolation


def test_flags_runs_no_argument() -> None:
    r"""Given no argument.
    When flags runs.
    Then it gives ("--settings", SETTINGS), and SETTINGS read as JSON denies "SendMessage" and
        "ListAgents" under permissions and nothing else.
    """
    assert isolation.flags() == ("--settings", isolation.SETTINGS)
    assert json.loads(isolation.SETTINGS) == {
        "permissions": {"deny": ["SendMessage", "ListAgents"]}
    }
