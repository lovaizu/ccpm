"""The cases of ci/command.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_pulls_watch_a_repository_whose_first_look_finds_one() -> None:
    r"""Given a repository whose first look finds one failing pull request, and a clock that records
        its pauses.
    When pulls watch runs until the clock's second pause ends it.
    Then the ledger holds one notice with its id and the repository, branch, pull, into, commit, ci
        "failed", and checks, locks/watch.pid held this process's id while it ran, and the next look
        took the pause that pace asks for.
    """
    pytest.skip("TODO(rn@ccpm): fill pulls_watch_a_repository_whose_first_look_finds_one")
