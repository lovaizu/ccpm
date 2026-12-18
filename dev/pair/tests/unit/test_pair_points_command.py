"""The cases of points/command.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_points_next_one_waiting_point() -> None:
    r"""Given one waiting point.
    When points next runs.
    Then it prints its JSON line in the form of point.schema.json, exits 0, and the point lies in
        open.
    """
    pytest.skip("TODO(rn@ccpm): fill points_next_one_waiting_point")


def test_points_next_no_waiting_point() -> None:
    r"""Given no waiting point.
    When points next runs.
    Then it prints nothing and exits 0.
    """
    pytest.skip("TODO(rn@ccpm): fill points_next_no_waiting_point")


def test_points_next_a_point_open_and_one_waiting() -> None:
    r"""Given a point open and one waiting.
    When points next runs with --again.
    Then it prints the open one's line.
    """
    pytest.skip("TODO(rn@ccpm): fill points_next_a_point_open_and_one_waiting")


def test_points_close_an_open_point_that_holds_a_piece() -> None:
    r"""Given an open point that holds a piece.
    When points close runs with its id.
    Then it exits 1, saying that the answer goes by session say --answers, and the point stays open.
    """
    pytest.skip("TODO(rn@ccpm): fill points_close_an_open_point_that_holds_a_piece")


def test_points_close_an_open_point_that_holds_no_piece() -> None:
    r"""Given an open point that holds no piece.
    When points close runs with its id.
    Then it exits 0 and the point lies in closed.
    """
    pytest.skip("TODO(rn@ccpm): fill points_close_an_open_point_that_holds_no_piece")


def test_points_runs_the_verb_add_and_no_verb() -> None:
    r"""Given the verb add, and no verb.
    When points runs with each.
    Then each exits 2 with the usage, and no point is made.
    """
    pytest.skip("TODO(rn@ccpm): fill points_runs_the_verb_add_and_no_verb")


def test_points_list_an_open_and_a_waiting_point() -> None:
    r"""Given an open and a waiting point.
    When points list runs.
    Then it prints the open one first, then the waiting one, each as one JSON line.
    """
    pytest.skip("TODO(rn@ccpm): fill points_list_an_open_and_a_waiting_point")


def test_points_open_an_open_point_and_a_waiting_one() -> None:
    r"""Given an open point and a waiting one.
    When points open runs.
    Then it prints the open one as one JSON line and nothing of the waiting one, and exits 0.
    With no point open it prints nothing and exits 0.
    """
    pytest.skip("TODO(rn@ccpm): fill points_open_an_open_point_and_a_waiting_one")
