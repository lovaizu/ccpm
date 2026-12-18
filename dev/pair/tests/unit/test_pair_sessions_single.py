"""The cases of sessions/single.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_held_enters_no_holder_of_the_kind_wait() -> None:
    r"""Given no holder of the kind "wait".
    When held enters.
    Then it enters, and locks/wait.pid holds this process's id while it holds.
    """
    pytest.skip("TODO(rn@ccpm): fill held_enters_no_holder_of_the_kind_wait")


def test_held_enters_a_holder_of_wait_that_runs() -> None:
    r"""Given a holder of "wait" that runs.
    When held enters for "wait".
    Then it refuses naming the holder's process, does not enter, and leaves locks/wait.pid as it
        was.
    """
    pytest.skip("TODO(rn@ccpm): fill held_enters_a_holder_of_wait_that_runs")


def test_held_enters_a_holder_of_wait_that_runs_2() -> None:
    r"""Given a holder of "wait" that runs.
    When held enters for "watch".
    Then it enters, and both files hold their own process's id.
    """
    pytest.skip("TODO(rn@ccpm): fill held_enters_a_holder_of_wait_that_runs_2")


def test_held_enters_a_lockswaitpid_whose_process_no_longer_runs() -> None:
    r"""Given a locks/wait.pid whose process no longer runs.
    When held enters for "wait".
    Then it enters and the file holds this process's id.
    """
    pytest.skip("TODO(rn@ccpm): fill held_enters_a_lockswaitpid_whose_process_no_longer_runs")


def test_held_enters_a_hold_that_ended_by_leaving_its() -> None:
    r"""Given a hold that ended by leaving its context, once by the end and once by an exception.
    When held enters again.
    Then the file is gone after each and the next one enters.
    """
    pytest.skip("TODO(rn@ccpm): fill held_enters_a_hold_that_ended_by_leaving_its")
