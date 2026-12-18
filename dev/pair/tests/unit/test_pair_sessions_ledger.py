"""The cases of sessions/ledger.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_keep_runs_two_notices_kept_at_the_nanoseconds_1() -> None:
    r"""Given two notices kept at the nanoseconds 1 and 2.
    When keep runs for each.
    Then the ids sort in the order kept, each notice lies in kept/<id>.json with its fields and its
        id, and keep gives the id.
    """
    pytest.skip("TODO(rn@ccpm): fill keep_runs_two_notices_kept_at_the_nanoseconds_1")


def test_both_run_two_keeps_at_the_same_nanosecond_from() -> None:
    r"""Given two keeps at the same nanosecond from the processes 10 and 11.
    When both run.
    Then two different ids are given, and both notices lie in kept.
    """
    pytest.skip("TODO(rn@ccpm): fill both_run_two_keeps_at_the_same_nanosecond_from")


def test_hand_runs_three_kept_notices() -> None:
    r"""Given three kept notices.
    When hand runs, and then runs again.
    Then the first gives the three in the order of their ids and each now lies in handed, kept holds
        none, and the second gives none.
    """
    pytest.skip("TODO(rn@ccpm): fill hand_runs_three_kept_notices")


def test_reopen_runs_two_handed_notices() -> None:
    r"""Given two handed notices.
    When reopen runs, and then runs again.
    Then the first gives 2 and both lie in kept, and the second gives 0.
    """
    pytest.skip("TODO(rn@ccpm): fill reopen_runs_two_handed_notices")


def test_openones_runs_one_notice_each_in_kept_handed_settled() -> None:
    r"""Given one notice each in kept, handed, settled, and raised.
    When open_ones runs.
    Then it gives the kept and the handed one, oldest first, and not the settled or the raised one.
    """
    pytest.skip("TODO(rn@ccpm): fill openones_runs_one_notice_each_in_kept_handed_settled")


def test_settle_runs_an_open_notice() -> None:
    r"""Given an open notice.
    When settle runs at the nanosecond 500 with a reason.
    Then the notice lies in settled with the reason and settledAt 500, and open_ones no longer holds
        it.
    """
    pytest.skip("TODO(rn@ccpm): fill settle_runs_an_open_notice")


def test_settle_runs_a_notice_already_settled() -> None:
    r"""Given a notice already settled.
    When settle runs again.
    Then it refuses naming the state settled, and the notice is as it was.
    """
    pytest.skip("TODO(rn@ccpm): fill settle_runs_a_notice_already_settled")


def test_settle_runs_an_unknown_id_and_an_open_notice() -> None:
    r"""Given an unknown id, and an open notice with an empty reason.
    When settle runs for each.
    Then each refuses, the first naming the id and the second naming reason, and the open notice
        stays open.
    """
    pytest.skip("TODO(rn@ccpm): fill settle_runs_an_unknown_id_and_an_open_notice")


def test_raise_runs_an_open_notice() -> None:
    r"""Given an open notice.
    When raise_ runs with a point id.
    Then the notice lies in raised with that point id.
    """
    pytest.skip("TODO(rn@ccpm): fill raise_runs_an_open_notice")


def test_raise_runs_a_settled_notice() -> None:
    r"""Given a settled notice.
    When raise_ runs.
    Then it refuses naming the state settled, and the notice is as it was.
    """
    pytest.skip("TODO(rn@ccpm): fill raise_runs_a_settled_notice")


def test_settled_runs_three_settled_notices_at_the_nanoseconds_100() -> None:
    r"""Given three settled notices at the nanoseconds 100, 200, and 300.
    When settled runs with none, and then with 200.
    Then the first gives the three with their reasons, oldest first, and the second gives the
        notices at 200 and 300.
    """
    pytest.skip("TODO(rn@ccpm): fill settled_runs_three_settled_notices_at_the_nanoseconds_100")


def test_hand_runs_a_flat_file_noticesnamejson_left_by_an() -> None:
    r"""Given a flat file notices/<name>.json left by an earlier pair.
    When hand runs.
    Then it gives that notice with the file name, less .json, as its id, as one read as kept.
    """
    pytest.skip("TODO(rn@ccpm): fill hand_runs_a_flat_file_noticesnamejson_left_by_an")
