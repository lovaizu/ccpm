"""The cases of sessions/point_input.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_read_runs_a_whole_form_of_a_question_three() -> None:
    r"""Given a whole form of a question, three options, the recommendation 2, and grounds.
    When read runs, and then text_of on its result.
    Then read gives the form as given, and text_of gives a text that holds the question, the three
        options numbered from 1 each with its label and what it leads to, the number 2 marked as
        recommended, and the grounds, in this order.
    """
    pytest.skip("TODO(rn@ccpm): fill read_runs_a_whole_form_of_a_question_three")


def test_read_runs_a_form_with_two_options_and_a() -> None:
    r"""Given a form with two options, and a form with one.
    When read runs for each.
    Then the first is read and the second refuses naming options.
    """
    pytest.skip("TODO(rn@ccpm): fill read_runs_a_form_with_two_options_and_a")


def test_read_runs_a_form_with_the_recommendation_1_one() -> None:
    r"""Given a form with the recommendation 1, one with the number of options, one with 0, and one
        past the last.
    When read runs for each.
    Then the first two are read, and the other two refuse naming recommendedFrom1.
    """
    pytest.skip("TODO(rn@ccpm): fill read_runs_a_form_with_the_recommendation_1_one")


def test_read_runs_a_form_with_no_grounds_one_with() -> None:
    r"""Given a form with no grounds, one with an empty question, and one whose option has no
        leadsTo.
    When read runs for each.
    Then each refuses naming its field: grounds, question, and options.
    """
    pytest.skip("TODO(rn@ccpm): fill read_runs_a_form_with_no_grounds_one_with")


def test_read_runs_text_that_is_not_json() -> None:
    r"""Given text that is not JSON.
    When read runs.
    Then it refuses saying that the point is given as JSON in the form of point-input.schema.json on
        stdin.
    """
    pytest.skip("TODO(rn@ccpm): fill read_runs_text_that_is_not_json")
