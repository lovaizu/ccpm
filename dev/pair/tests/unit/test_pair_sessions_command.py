"""The cases of sessions/command.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_notice_wait_two_kept_notices_and_a_clock_that() -> None:
    r"""Given two kept notices and a clock that records its pauses.
    When notice wait runs.
    Then it prints two JSON lines, each in the form of notice.schema.json with its id, exits 0, both
        notices lie in handed, locks/wait.pid held this process's id while it ran, and no pause was
        taken.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_wait_two_kept_notices_and_a_clock_that")


def test_notice_wait_nothing_kept_two_notices_handed_before_and() -> None:
    r"""Given nothing kept, two notices handed before, and a third kept at the second pause.
    When notice wait runs.
    Then it pauses twice by 0.2 seconds of the faked clock, prints the third alone, and exits 0.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_wait_nothing_kept_two_notices_handed_before_and")


def test_notice_reopen_two_handed_notices() -> None:
    r"""Given two handed notices.
    When notice reopen runs.
    Then it prints 2, exits 0, and both lie in kept.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_reopen_two_handed_notices")


def test_notice_list_a_kept_and_a_handed_notice() -> None:
    r"""Given a kept and a handed notice.
    When notice list runs.
    Then it prints each as one JSON line, oldest first, and moves none.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_list_a_kept_and_a_handed_notice")


def test_notice_settle_an_open_notice_and_its_reason_on() -> None:
    r"""Given an open notice and its reason on stdin.
    When notice settle runs with its id.
    Then it exits 0 and prints nothing, and the notice lies in settled with the reason.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_settle_an_open_notice_and_its_reason_on")


def test_notice_settle_an_unknown_id_an_id_that_is() -> None:
    r"""Given an unknown id, an id that is settled, and an open id with an empty reason.
    When notice settle runs for each.
    Then each exits 1, naming the id, its state, and the reason in turn, and changes nothing.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_settle_an_unknown_id_an_id_that_is")


def test_notice_raise_an_open_notice_of_a_piece_and() -> None:
    r"""Given an open notice of a piece and a whole point's JSON on stdin.
    When notice raise runs with its id.
    Then it exits 0, prints the point's id, a waiting point holds the composed text and the turn's
        texts, and the notice lies in raised.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_raise_an_open_notice_of_a_piece_and")


def test_notice_raise_an_open_notice_and_a_form_with() -> None:
    r"""Given an open notice and a form with one option, and a form for a notice that is not open.
    When notice raise runs for each.
    Then each exits 1, naming options and the state, and no point is made.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_raise_an_open_notice_and_a_form_with")


def test_notice_raiseopen_one_open_notice_and_one_settled() -> None:
    r"""Given one open notice and one settled.
    When notice raise-open runs with both ids.
    Then it prints the id of one point, which holds the notice's own message and the turn's texts,
        and the settled one is left as it is.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_raiseopen_one_open_notice_and_one_settled")


def test_notice_trouble_a_troubles_text_on_stdin_and_an() -> None:
    r"""Given a trouble's text on stdin, and an empty text.
    When notice trouble runs for each.
    Then the first prints the point's id and exits 0 with a waiting point of no piece, and the
        second exits 1 and makes none.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_trouble_a_troubles_text_on_stdin_and_an")


def test_notice_settled_settled_notices_at_the_nanoseconds_100_and() -> None:
    r"""Given settled notices at the nanoseconds 100 and 300.
    When notice settled runs with none, and with --since 200.
    Then the first prints both with their reasons and the second prints the one at 300.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_settled_settled_notices_at_the_nanoseconds_100_and")


def test_notice_keep_a_hook_input_of_a_turns_end() -> None:
    r"""Given a hook input of a turn's end that waits, one of a turn's start with no trouble, and
        one of a turn's start with a trouble.
    When notice keep runs for each.
    Then the first and the third lie in kept, each with an id, and the second leaves nothing.
    """
    pytest.skip("TODO(rn@ccpm): fill notice_keep_a_hook_input_of_a_turns_end")


def test_session_say_an_open_point_of_this_piece_and() -> None:
    r"""Given an open point of this piece and the word on stdin.
    When session say runs with --answers <point id>.
    Then the word reaches the session first, then the point lies in closed, and it exits 0.
    """
    pytest.skip("TODO(rn@ccpm): fill session_say_an_open_point_of_this_piece_and")


def test_session_say_a_point_that_is_not_open_and() -> None:
    r"""Given a point that is not open, and a point of another piece.
    When session say runs with --answers for each.
    Then each exits 1 and delivers nothing.
    """
    pytest.skip("TODO(rn@ccpm): fill session_say_a_point_that_is_not_open_and")


def test_session_say_an_open_point_and_a_delivery_that() -> None:
    r"""Given an open point and a delivery that fails.
    When session say runs with --answers.
    Then it exits 2 and the point stays open.
    """
    pytest.skip("TODO(rn@ccpm): fill session_say_an_open_point_and_a_delivery_that")


def test_session_say_an_open_point() -> None:
    r"""Given an open point.
    When session say runs without --answers.
    Then the word is delivered and the point stays open.
    """
    pytest.skip("TODO(rn@ccpm): fill session_say_an_open_point")


def test_session_glance_two_pieces_on_this_computer() -> None:
    r"""Given two pieces on this computer.
    When session glance runs.
    Then it prints two JSON lines, each in the form of glance.schema.json, and exits 0.
    """
    pytest.skip("TODO(rn@ccpm): fill session_glance_two_pieces_on_this_computer")


def test_it_runs_each_new_subcommand_with_one_argument_too() -> None:
    r"""Given each new subcommand with one argument too many.
    When it runs.
    Then it exits 2 with the usage, and changes nothing.
    """
    pytest.skip("TODO(rn@ccpm): fill it_runs_each_new_subcommand_with_one_argument_too")


def test_session_start_a_piece_started_under_herdr() -> None:
    r"""Given a piece started under herdr.
    When session start runs.
    Then the argv of the agent holds isolation.flags() after --.
    """
    pytest.skip("TODO(rn@ccpm): fill session_start_a_piece_started_under_herdr")


def test_session_start_a_piece_started_without_herdr() -> None:
    r"""Given a piece started without herdr.
    When session start runs.
    Then the argv of claude --bg holds isolation.flags().
    """
    pytest.skip("TODO(rn@ccpm): fill session_start_a_piece_started_without_herdr")


def test_role_start_a_ci_agent_and_an_evaluator_each() -> None:
    r"""Given a CI agent and an evaluator, each with herdr and without.
    When role start runs for each.
    Then each argv holds isolation.flags().
    """
    pytest.skip("TODO(rn@ccpm): fill role_start_a_ci_agent_and_an_evaluator_each")
