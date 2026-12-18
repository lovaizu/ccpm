"""The cases of points/store.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_add_runs_two_points_added_at_the_nanoseconds_1() -> None:
    r"""Given two points added at the nanoseconds 1 and 2.
    When add runs for each.
    Then each lies in waiting/<id>.json with its piece, text, and said texts, the ids sort in the
        order added, and each id is given.
    """
    pytest.skip("TODO(rn@ccpm): fill add_runs_two_points_added_at_the_nanoseconds_1")


def test_next_runs_two_waiting_points_and_none_open() -> None:
    r"""Given two waiting points and none open.
    When next_ runs.
    Then it gives the older with its fields and it lies in open, and the other still waits.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_two_waiting_points_and_none_open")


def test_next_runs_no_waiting_point() -> None:
    r"""Given no waiting point.
    When next_ runs.
    Then it gives none.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_no_waiting_point")


def test_next_runs_a_point_open_and_two_waiting() -> None:
    r"""Given a point open and two waiting.
    When next_ runs.
    Then it gives none, and no point moves.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_a_point_open_and_two_waiting")


def test_next_runs_a_point_open() -> None:
    r"""Given a point open.
    When next_ runs with again true.
    Then it gives the open one, and no point moves.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_a_point_open")


def test_next_runs_no_point_open_and_two_waiting() -> None:
    r"""Given no point open and two waiting.
    When next_ runs with again true.
    Then it gives the older, which lies in open.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_no_point_open_and_two_waiting")


def test_close_runs_an_open_point_of_the_piece_ownerrepo() -> None:
    r"""Given an open point of the piece owner/repo feat-x.
    When close runs at the nanosecond 50 with that piece.
    Then the point lies in closed with closedAt 50.
    """
    pytest.skip("TODO(rn@ccpm): fill close_runs_an_open_point_of_the_piece_ownerrepo")


def test_close_runs_a_point_that_is_not_open_and() -> None:
    r"""Given a point that is not open, and an open one of another piece.
    When close runs for each.
    Then each refuses, naming the state and the piece, and moves nothing.
    """
    pytest.skip("TODO(rn@ccpm): fill close_runs_a_point_that_is_not_open_and")


def test_close_runs_an_open_point_that_holds_a_piece() -> None:
    r"""Given an open point that holds a piece.
    When close runs with no piece.
    Then it refuses and the point stays open.
    """
    pytest.skip("TODO(rn@ccpm): fill close_runs_an_open_point_that_holds_a_piece")


def test_close_runs_an_open_point_that_holds_no_piece() -> None:
    r"""Given an open point that holds no piece.
    When close runs with no piece.
    Then the point lies in closed.
    """
    pytest.skip("TODO(rn@ccpm): fill close_runs_an_open_point_that_holds_no_piece")


def test_next_runs_a_point_closed_and_one_waiting() -> None:
    r"""Given a point closed and one waiting.
    When next_ runs.
    Then it gives the waiting one.
    """
    pytest.skip("TODO(rn@ccpm): fill next_runs_a_point_closed_and_one_waiting")


def test_listing_runs_one_open_point_and_two_waiting() -> None:
    r"""Given one open point and two waiting.
    When listing runs.
    Then it gives the open one first and then the waiting ones in order, and no closed point.
    """
    pytest.skip("TODO(rn@ccpm): fill listing_runs_one_open_point_and_two_waiting")


def test_opened_runs_an_open_point_and_a_waiting_one() -> None:
    r"""Given an open point and a waiting one.
    When opened runs.
    Then it gives the open one with its fields and moves nothing; with none open it gives none.
    """
    pytest.skip("TODO(rn@ccpm): fill opened_runs_an_open_point_and_a_waiting_one")
