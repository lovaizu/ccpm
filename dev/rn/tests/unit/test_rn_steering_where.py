"""The line's form, how it shows the stage where the work stands among the flow's, is left open by
the architecture, so these cases hold what the line names, whatever its form."""

from __future__ import annotations

import pytest
import rn_files
from steering.where import told

SAID = [
    *rn_files.WORDS["stages"].values(),
    *rn_files.WORDS["waiting"].values(),
    rn_files.WORDS["none"],
]


def named(line: str, words: list[str]) -> list[str]:
    """Each of the words that the line names, in the order that it names them."""
    return sorted((each for each in words if each in line), key=line.index)


def stages_of(*names: str) -> list[str]:
    return [rn_files.WORDS["stages"][each] for each in names]


def test_the_hearing_names_itself_and_the_users_agreement_it_waits_on() -> None:
    """Given a flow of the hearing alone, its agreement awaited.
    When the line is built.
    Then it names, in the words of the talk, the hearing, then the user's agreement as what waits
    on them, and nothing else of the words."""
    line = told(rn_files.held_flow(rn_files.HEARING, "hearing"))
    assert named(line, SAID) == [*stages_of("hearing"), rn_files.WORDS["waiting"]["hearing"]]


def test_a_stage_in_the_users_hands_names_their_word_as_what_waits() -> None:
    """Given the basic flow whole, standing in the requirements, what they made in the user's
    hands.
    When the line is built.
    Then it names each of the flow's six stages in their order, then the user's word on the
    requirements as what waits on them."""
    line = told(rn_files.standing_at("requirements", "handed"))
    assert named(line, SAID) == [
        *stages_of(*rn_files.STAGES),
        rn_files.WORDS["waiting"]["requirements"],
    ]


@pytest.mark.parametrize(
    "at", ["design", "inspection", None], ids=["still-making", "the-inspection", "the-flow-ended"]
)
def test_while_nothing_is_in_the_users_hands_nothing_waits_on_them(at: str | None) -> None:
    """Given the basic flow whole, standing in the design with its word awaited, as it still
    makes; in the inspection, its pass awaited; or ended.
    When the line is built.
    Then it names each of the flow's six stages in their order, then that nothing waits on the
    user."""
    line = told(rn_files.standing_at(at))
    assert named(line, SAID) == [*stages_of(*rn_files.STAGES), rn_files.WORDS["none"]]


def test_the_line_names_only_the_stages_that_the_flow_takes() -> None:
    """Given a flow of the hearing given, the design unseen, and development and tests, standing
    in the design.
    When the line is built.
    Then it names the hearing, the design, and development and tests, in their order, then that
    nothing waits on the user."""
    stages = [
        {"stage": "hearing", "word": "awaited"},
        {"stage": "design"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    line = told(rn_files.standing_at("design", stages=stages))
    assert named(line, SAID) == [
        *stages_of("hearing", "design", "development-and-tests"),
        rn_files.WORDS["none"],
    ]
