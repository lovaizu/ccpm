"""The cases of sessions/restart.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_restart_runs_a_piece_whose_context_ran_large() -> None:
    r"""Given a piece whose context ran large.
    When restart runs at the nanosecond 3.
    Then the stage file holds { stage: "restarting", since: 3 } before the first word is given.
    """
    pytest.skip("TODO(rn@ccpm): fill restart_runs_a_piece_whose_context_ran_large")


def test_restart_runs_a_restart_stopped_by_a_trouble() -> None:
    r"""Given a restart stopped by a trouble.
    When restart runs.
    Then the stage file holds stopped and the notice of the trouble is kept, as before.
    """
    pytest.skip("TODO(rn@ccpm): fill restart_runs_a_restart_stopped_by_a_trouble")
