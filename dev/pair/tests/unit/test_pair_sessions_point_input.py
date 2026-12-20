"""The cases of sessions/point_input.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from dataclasses import asdict

import pytest
from records.fault import Refused
from sessions import point_input

_OPTIONS = [
    {"label": "Merge", "leadsTo": "feat-x goes to main"},
    {"label": "Wait", "leadsTo": "feat-x stays open"},
    {"label": "Close", "leadsTo": "feat-x is dropped"},
]


def _form(**more: object) -> dict[str, object]:
    return {
        "question": "Merge the pull request of feat-x?",
        "options": _OPTIONS,
        "recommendedFrom1": 2,
        "grounds": "おすすめは2です。最後のコミットでCIがまだ動いていません。",
        **more,
    }


def test_read_runs_a_whole_form_of_a_question_three() -> None:
    r"""Given a whole form of a question, three options, the recommendation 2, and grounds.
    When read runs, and then text_of on its result.
    Then read gives the form as given, and text_of gives a text that holds the question, the three
        options numbered from 1 each with its label and what it leads to, the number 2 marked
        with ★, and the grounds as given, with no word added, in this order.
    """
    form = _form()
    read = point_input.read(json.dumps(form))
    assert asdict(read) == form
    assert point_input.text_of(read) == (
        "Merge the pull request of feat-x?\n"
        "\n"
        "1. Merge: feat-x goes to main\n"
        "2. Wait: feat-x stays open ★\n"
        "3. Close: feat-x is dropped\n"
        "\n"
        "おすすめは2です。最後のコミットでCIがまだ動いていません。"
    )


def test_read_runs_a_form_with_two_options_and_a() -> None:
    r"""Given a form with two options, and a form with one.
    When read runs for each.
    Then the first is read and the second refuses naming options.
    """
    two = _form(options=_OPTIONS[:2])
    assert len(point_input.read(json.dumps(two)).options) == 2
    with pytest.raises(Refused, match="options"):
        point_input.read(json.dumps(_form(options=_OPTIONS[:1])))


def test_read_runs_a_form_with_the_recommendation_1_one() -> None:
    r"""Given a form with the recommendation 1, one with the number of options, one with 0, and one
        past the last.
    When read runs for each.
    Then the first two are read, and the other two refuse naming recommendedFrom1.
    """
    for chosen in (1, 3):
        assert (
            point_input.read(json.dumps(_form(recommendedFrom1=chosen))).recommendedFrom1 == chosen
        )
    for chosen in (0, 4):
        with pytest.raises(Refused, match="recommendedFrom1"):
            point_input.read(json.dumps(_form(recommendedFrom1=chosen)))


def test_read_runs_a_form_with_no_grounds_one_with() -> None:
    r"""Given a form with no grounds, one with an empty question, and one whose option has no
        leadsTo.
    When read runs for each.
    Then each refuses naming its field: grounds, question, and options.
    """
    without = {key: value for key, value in _form().items() if key != "grounds"}
    with pytest.raises(Refused, match="grounds"):
        point_input.read(json.dumps(without))
    with pytest.raises(Refused, match="question"):
        point_input.read(json.dumps(_form(question="")))
    cut = [{"label": "Merge", "leadsTo": "x"}, {"label": "Wait"}]
    with pytest.raises(Refused, match="options"):
        point_input.read(json.dumps(_form(options=cut)))


def test_read_runs_text_that_is_not_json() -> None:
    r"""Given text that is not JSON.
    When read runs.
    Then it refuses saying that the point is given as JSON in the form of point-input.schema.json on
        stdin.
    """
    for given in ("not json", "[1, 2]"):
        with pytest.raises(Refused, match="point-input.schema.json on stdin"):
            point_input.read(given)


def test_read_runs_a_form_with_true_as_the_recommendation() -> None:
    r"""Given a form whose recommendedFrom1 is true.
    When read runs.
    Then it refuses naming recommendedFrom1, as true is no option number.
    """
    with pytest.raises(Refused, match="recommendedFrom1"):
        point_input.read(json.dumps(_form(recommendedFrom1=True)))


def test_read_runs_a_form_with_a_field_the_schema_refuses() -> None:
    r"""Given a form with a field that the schema doesn't hold, and a form whose option has one.
    When read runs for each.
    Then each refuses naming the field, as additionalProperties is false in the schema.
    """
    with pytest.raises(Refused, match="note"):
        point_input.read(json.dumps(_form(note="x")))
    extra = [{"label": "Merge", "leadsTo": "x", "hint": "y"}, _OPTIONS[1]]
    with pytest.raises(Refused, match="options.*label and leadsTo"):
        point_input.read(json.dumps(_form(options=extra)))


def test_read_runs_a_label_that_starts_with_its_own_number() -> None:
    r"""Given a form whose first label starts with "1.", and one that holds a number only inside.
    When read runs for each.
    Then the first refuses naming the number, as text_of numbers each option itself, and the
        second is read.
    """
    first = {"label": "1. Merge", "leadsTo": "feat-x goes to main"}
    with pytest.raises(Refused, match="starts with a number"):
        point_input.read(json.dumps(_form(options=[first, *_OPTIONS[1:]])))
    inside = {"label": "Merge in 2 days", "leadsTo": "feat-x goes to main"}
    assert point_input.read(json.dumps(_form(options=[inside, *_OPTIONS[1:]])))
