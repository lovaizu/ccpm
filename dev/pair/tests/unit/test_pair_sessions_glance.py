"""The cases of sessions/glance.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_stageto_runs_a_piece_with_no_stage_file_at() -> None:
    r"""Given a piece with no stage file at the nanosecond 0 and then the nanosecond 60e9.
    When stage_to runs for working at 0, and then stage_to runs for settling at 60e9.
    Then the stage file holds { stage: "settling", since: 60e9 }, and lines at 120e9 gives one line
        of stage settling and minutesInStage 1.
    """
    pytest.skip("TODO(rn@ccpm): fill stageto_runs_a_piece_with_no_stage_file_at")


def test_stageto_runs_a_piece_whose_stage_file_holds_working() -> None:
    r"""Given a piece whose stage file holds working since 0.
    When stage_to runs for working at 90e9.
    Then since stays 0, and lines at 90e9 gives minutesInStage 1.
    """
    pytest.skip("TODO(rn@ccpm): fill stageto_runs_a_piece_whose_stage_file_holds_working")


def test_stageto_runs_a_piece_on_the_branch_featx_of() -> None:
    r"""Given a piece on the branch "feat/x" of owner/repo.
    When stage_to runs for working.
    Then the file lies at stages/owner/repo/feat/x.json and lines reads it back with the name
        "feat/x".
    """
    pytest.skip("TODO(rn@ccpm): fill stageto_runs_a_piece_on_the_branch_featx_of")


def test_lines_runs_sessions_whose_stage_files_hold_working_settling() -> None:
    r"""Given sessions whose stage files hold working, settling, restarting, and stopped.
    When lines runs.
    Then it gives one line for each, with that stage and its name, in the order of repository and
        branch.
    """
    pytest.skip("TODO(rn@ccpm): fill lines_runs_sessions_whose_stage_files_hold_working_settling")


def test_lines_runs_a_piece_whose_stage_file_holds_stopped() -> None:
    r"""Given a piece whose stage file holds stopped and which has a waiting point, and one that has
        an open point.
    When lines runs.
    Then both lines are of stage "asks-you" with minutesInStage counted from when the point was
        added.
    """
    pytest.skip("TODO(rn@ccpm): fill lines_runs_a_piece_whose_stage_file_holds_stopped")


def test_lines_runs_a_stage_file_that_holds_since_0() -> None:
    r"""Given a stage file that holds since 0, and now 59.999 s, then 60 s, then 179 s.
    When lines runs for each now.
    Then minutesInStage is 0, 1, and 2.
    """
    pytest.skip("TODO(rn@ccpm): fill lines_runs_a_stage_file_that_holds_since_0")


def test_lines_runs_a_session_on_this_computer_that_has() -> None:
    r"""Given a session on this computer that has no stage file.
    When lines runs at any time.
    Then it gives one line of stage "working" and minutesInStage 0.
    """
    pytest.skip("TODO(rn@ccpm): fill lines_runs_a_session_on_this_computer_that_has")


def test_lines_runs_no_session_on_this_computer_and_a() -> None:
    r"""Given no session on this computer, and a piece whose session has ended but whose stage file
        is left.
    When lines runs.
    Then it gives no line.
    """
    pytest.skip("TODO(rn@ccpm): fill lines_runs_no_session_on_this_computer_and_a")
