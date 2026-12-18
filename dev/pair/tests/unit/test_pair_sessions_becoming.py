"""The cases of sessions/becoming.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_raiseagentspoint_runs_an_open_notice_of_a_piece_a() -> None:
    r"""Given an open notice of a piece, a whole point from the notice agent, and the texts of the
        piece's last turn.
    When raise_agents_point runs.
    Then a waiting point holds the piece, the text that text_of composed, and the turn's texts, the
        ledger holds the notice as raised with that point's id, and the id is given.
    """
    pytest.skip("TODO(rn@ccpm): fill raiseagentspoint_runs_an_open_notice_of_a_piece_a")


def test_raiseascame_runs_two_open_notices_and_a_settled_one() -> None:
    r"""Given two open notices and a settled one.
    When raise_as_came runs with the three ids.
    Then a point is made for each open notice with the notice's own message and the turn's texts,
        the settled one is left alone, and the ids of the two points are given.
    """
    pytest.skip("TODO(rn@ccpm): fill raiseascame_runs_two_open_notices_and_a_settled_one")


def test_raiseascame_runs_a_ci_notice_that_holds_no_piece() -> None:
    r"""Given a CI notice that holds no piece.
    When raise_as_came runs with its id.
    Then the point holds no piece and a text that names its repository and its pull request.
    """
    pytest.skip("TODO(rn@ccpm): fill raiseascame_runs_a_ci_notice_that_holds_no_piece")


def test_raisetrouble_runs_a_text_of_pairs_own_trouble() -> None:
    r"""Given a text of pair's own trouble.
    When raise_trouble runs.
    Then a waiting point with no piece, that text, and no said text is made and its id given.
    """
    pytest.skip("TODO(rn@ccpm): fill raisetrouble_runs_a_text_of_pairs_own_trouble")


def test_raiseagentspoint_runs_a_notice_that_is_not_open() -> None:
    r"""Given a notice that is not open.
    When raise_agents_point runs.
    Then it refuses, no point is made, and the notice's state is as it was.
    """
    pytest.skip("TODO(rn@ccpm): fill raiseagentspoint_runs_a_notice_that_is_not_open")
