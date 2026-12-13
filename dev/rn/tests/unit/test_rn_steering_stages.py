from __future__ import annotations

import copy
from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.stages import heard


def test_the_hearings_start_makes_the_first_flow_of_the_hearing_alone() -> None:
    """Given a work with no flows, and an aim's flow with the line's words alone, before the
    language of the talk is settled.
    When the hearing is heard.
    Then the work holds one flow: the hearing alone, its agreement awaited, the work standing in
    it, with those words."""
    told = rn_files.told_flow(words=rn_files.STARTING_WORDS)
    assert heard([], told) == [
        rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_WORDS)
    ]


def test_a_work_with_no_flows_and_no_flow_told_is_refused() -> None:
    """Given a work with no flows, and an aim with no flow.
    When the hearing is heard.
    Then Wrong is raised, as a work's steering begins with its flow at the hearing."""
    with pytest.raises(Wrong):
        heard([], None)


def test_no_flow_told_keeps_the_flows_as_held() -> None:
    """Given a work standing in the design of its one flow, and an aim with no flow.
    When the hearing is heard.
    Then the flows stay as held."""
    flows = [rn_files.held_flow(rn_files.HELD, "design")]
    assert heard(flows, None) == [rn_files.held_flow(rn_files.HELD, "design")]


def test_words_settled_in_the_hearing_replace_the_words_it_started_with() -> None:
    """Given a work whose one flow holds the hearing alone, awaited, in the starting words, and an
    aim's flow with the words in the language that the talk settled.
    When the hearing is heard.
    Then the flow holds the hearing alone, still awaited, with the settled words."""
    flows = [rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_WORDS)]
    assert heard(flows, rn_files.told_flow()) == [rn_files.held_flow(rn_files.HEARING, "hearing")]


def test_the_stages_agreed_at_the_hearing_fill_its_flow() -> None:
    """Given a work whose one flow holds the hearing alone, awaited, and an aim's flow with the
    basic flow whole, a prototype kept in the requirements, and the design seen.
    When the hearing is heard.
    Then the one flow holds the hearing with its agreement given, then each chosen stage in order,
    the requirements, the design, development and tests, and the inspection with their words
    awaited and the requirements keeping the prototype, the refactoring with none as the user
    chose not to see it, and the work still standing in the hearing."""
    flows = [rn_files.held_flow(rn_files.HEARING, "hearing")]
    assert heard(flows, rn_files.told_flow(rn_files.CHOSEN)) == [
        rn_files.held_flow(rn_files.HELD, "hearing")
    ]


def test_a_flow_that_skips_stages_holds_only_those_chosen() -> None:
    """Given a work whose one flow holds the hearing alone, and an aim's flow that starts at the
    design, unseen, then development and tests.
    When the hearing is heard.
    Then the flow holds the hearing given, the design with no word, and development and tests with
    their word awaited, as the user tries the work there whatever they chose to see."""
    flows = [rn_files.held_flow(rn_files.HEARING, "hearing")]
    told = rn_files.told_flow([{"stage": "design"}, {"stage": "development-and-tests"}])
    held = [
        {"stage": "hearing", "word": "given"},
        {"stage": "design"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    assert heard(flows, told) == [rn_files.held_flow(held, "hearing")]


def test_a_seen_refactoring_waits_on_its_word() -> None:
    """Given a work whose one flow holds the hearing alone, and an aim's flow of development and
    tests, then the refactoring seen.
    When the hearing is heard.
    Then the refactoring's word is awaited, as the user chose to see what it makes."""
    flows = [rn_files.held_flow(rn_files.HEARING, "hearing")]
    told = rn_files.told_flow(
        [{"stage": "development-and-tests"}, {"stage": "refactoring", "seen": True}]
    )
    held = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": "awaited"},
        {"stage": "refactoring", "word": "awaited"},
    ]
    assert heard(flows, told) == [rn_files.held_flow(held, "hearing")]


# A flow that a new target left during the user's try of whether the work is enough, as it stood.
LEFT = rn_files.standing_at("development-and-tests", "handed")


@pytest.mark.parametrize(
    "before",
    [rn_files.held_flow(rn_files.HELD, None), LEFT],
    ids=["after-the-flow-ended", "during-the-users-try"],
)
def test_a_new_targets_hearing_opens_a_flow_of_the_hearing_alone(before: dict[str, Any]) -> None:
    """Given a work whose one flow has ended, or stands in development and tests with what it made
    in the user's hands, and an aim's flow with the line's words alone, as a new target's hearing
    starts.
    When the hearing is heard.
    Then the work holds that flow as it stood, then a flow of the hearing alone, its agreement
    awaited, the work standing in it, with those words."""
    told = rn_files.told_flow(words=rn_files.STARTING_WORDS)
    assert heard([copy.deepcopy(before)], told) == [
        before,
        rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_WORDS),
    ]


def test_the_stages_agreed_at_a_new_targets_hearing_fill_its_own_flow() -> None:
    """Given a work whose first flow a new target left in development and tests, what it made in
    the user's hands, and whose second holds the hearing alone, awaited, and an aim's flow for the
    new target of development and tests alone.
    When the hearing is heard.
    Then the first flow stays as it stood, and the second holds the hearing given and development
    and tests with their word awaited, the work standing in the hearing."""
    flows = [copy.deepcopy(LEFT), rn_files.held_flow(rn_files.HEARING, "hearing")]
    told = rn_files.told_flow([{"stage": "development-and-tests"}])
    new = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    assert heard(flows, told) == [LEFT, rn_files.held_flow(new, "hearing")]


@pytest.mark.parametrize(
    "flow",
    [rn_files.standing_at("design"), rn_files.held_flow(rn_files.HELD, None)],
    ids=["standing-in-a-stage", "ended"],
)
def test_stages_told_with_no_hearing_open_are_refused(flow: dict[str, Any]) -> None:
    """Given a work whose one flow, agreed at its hearing, stands in the design or has ended, and
    an aim's flow with stages.
    When the hearing is heard.
    Then Wrong is raised, as a new target's hearing opens its own flow with the hearing alone
    before the user agrees to its stages."""
    with pytest.raises(Wrong):
        heard([flow], rn_files.told_flow([{"stage": "development-and-tests"}]))


@pytest.mark.parametrize(
    "stages",
    [
        [{"stage": "design"}, {"stage": "requirements"}],
        [{"stage": "design"}, {"stage": "design"}],
        [{"stage": "hearing"}, {"stage": "design"}],
        [{"stage": "requirements", "seen": True}],
        [{"stage": "design", "prototype": True}],
    ],
    ids=["out-of-order", "twice", "the-hearing", "seen-elsewhere", "prototype-elsewhere"],
)
def test_stages_that_the_basic_flow_cant_take_are_refused(stages: list[dict[str, Any]]) -> None:
    """Given a work whose one flow holds the hearing alone, and an aim's flow whose stages leave
    the basic flow's order, name a stage twice, name the hearing among the stages chosen, say
    seen of a stage other than the design or the refactoring, or keep a prototype in a stage other
    than the requirements.
    When the hearing is heard.
    Then Wrong is raised, as the work's flow is the hearing with the stages chosen in the basic
    flow's order."""
    flows = [rn_files.held_flow(rn_files.HEARING, "hearing")]
    with pytest.raises(Wrong):
        heard(flows, rn_files.told_flow(stages))
