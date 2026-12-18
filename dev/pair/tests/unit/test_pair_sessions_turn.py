"""The cases of sessions/turn.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_started_runs_a_piece_whose_stage_file_holds_settling() -> None:
    r"""Given a piece whose stage file holds settling and whose records run succeeds.
    When started runs at the nanosecond 7 as the piece's next turn starts.
    Then the stage file holds { stage: "working", since: 7 }.
    """
    pytest.skip("TODO(rn@ccpm): fill started_runs_a_piece_whose_stage_file_holds_settling")


def test_started_runs_a_piece_whose_session_starts_a_turn() -> None:
    r"""Given a piece whose session starts a turn and whose records run fails.
    When started runs.
    Then the stage file holds stopped, and the hook's answer is the block with the reason, as
        before.
    """
    pytest.skip("TODO(rn@ccpm): fill started_runs_a_piece_whose_session_starts_a_turn")


def test_ended_runs_a_turns_end_that_waits_with_the() -> None:
    r"""Given a turn's end that waits, with the piece's work pushed.
    When ended runs at the nanosecond 9.
    Then the stage file holds { stage: "settling", since: 9 }.
    """
    pytest.skip("TODO(rn@ccpm): fill ended_runs_a_turns_end_that_waits_with_the")


def test_ended_runs_a_turns_end_with_a_background_task() -> None:
    r"""Given a turn's end with a background task still running, so that it does not wait.
    When ended runs.
    Then the stage file is as it was.
    """
    pytest.skip("TODO(rn@ccpm): fill ended_runs_a_turns_end_with_a_background_task")


def test_ended_runs_a_turns_end_that_waits_whose_records() -> None:
    r"""Given a turn's end that waits, whose records wait fails.
    When ended runs.
    Then the stage file holds stopped.
    """
    pytest.skip("TODO(rn@ccpm): fill ended_runs_a_turns_end_that_waits_whose_records")


def test_cleared_runs_a_piece_in_the_stage_settling() -> None:
    r"""Given a piece in the stage settling.
    When cleared runs.
    Then the stage file is as it was.
    """
    pytest.skip("TODO(rn@ccpm): fill cleared_runs_a_piece_in_the_stage_settling")
