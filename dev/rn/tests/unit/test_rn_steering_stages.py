from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.stages import heard


def test_the_hearings_start_makes_the_flow_of_the_hearing_alone() -> None:
    """Given a work with no flow, and an aim's flow with the stages' names alone, before the
    language of the talk is settled.
    When the hearing is heard.
    Then the work's flow is the hearing alone, its agreement awaited, the work standing in it,
    with those names."""
    told = rn_files.told_flow(names=rn_files.STARTING_NAMES)
    assert heard(None, told) == rn_files.held_flow(
        rn_files.HEARING, "hearing", rn_files.STARTING_NAMES
    )


def test_a_work_with_no_flow_and_no_flow_told_is_refused() -> None:
    """Given a work with no flow, and an aim with no flow.
    When the hearing is heard.
    Then Wrong is raised, as a work's steering begins with its flow at the hearing."""
    with pytest.raises(Wrong):
        heard(None, None)


def test_no_flow_told_keeps_the_flow_as_held() -> None:
    """Given a work standing in the design, and an aim with no flow.
    When the hearing is heard.
    Then the flow stays as held."""
    flow = rn_files.held_flow(rn_files.HELD, "design")
    assert heard(flow, None) == rn_files.held_flow(rn_files.HELD, "design")


def test_names_settled_in_the_hearing_replace_the_names_it_started_with() -> None:
    """Given a work whose flow holds the hearing alone, awaited, in the starting names, and an
    aim's flow with the names in the language that the talk settled.
    When the hearing is heard.
    Then the flow holds the hearing alone, still awaited, with the settled names."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_NAMES)
    assert heard(flow, rn_files.told_flow()) == rn_files.held_flow(rn_files.HEARING, "hearing")


def test_names_given_during_the_flow_rename_its_stages_where_it_stands() -> None:
    """Given a work standing in development and tests, in the starting names, and an aim's flow
    with the names alone.
    When the hearing is heard.
    Then the flow stands where it stood, with the names given, as a flow that hasn't ended takes
    no new hearing."""
    flow = rn_files.standing_at("development-and-tests", names=rn_files.STARTING_NAMES)
    assert heard(flow, rn_files.told_flow()) == rn_files.standing_at("development-and-tests")


def test_the_stages_agreed_at_the_hearing_fill_its_flow() -> None:
    """Given a work whose flow holds the hearing alone, awaited, and an aim's flow with the basic
    flow whole and a prototype kept in the requirements.
    When the hearing is heard.
    Then the flow holds the hearing with its agreement given, then each chosen stage in order, the
    requirements keeping the prototype and the inspection alone awaiting a word, its pass, and the
    work still standing in the hearing."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert heard(flow, rn_files.told_flow(rn_files.CHOSEN)) == rn_files.held_flow(
        rn_files.HELD, "hearing"
    )


def test_a_flow_that_skips_stages_holds_only_those_chosen() -> None:
    """Given a work whose flow holds the hearing alone, and an aim's flow that starts at the
    design, then development and tests.
    When the hearing is heard.
    Then the flow holds the hearing given, the design, and development and tests."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    told = rn_files.told_flow([{"stage": "design"}, {"stage": "development-and-tests"}])
    held = [
        {"stage": "hearing", "word": "given"},
        {"stage": "design"},
        {"stage": "development-and-tests"},
    ]
    assert heard(flow, told) == rn_files.held_flow(held, "hearing")


def test_a_new_targets_hearing_opens_the_ended_flow_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the stages' names alone, as a new
    target's hearing starts.
    When the hearing is heard.
    Then the work's flow is the hearing alone in the ended one's place, its agreement awaited, the
    work standing in it, with those names."""
    told = rn_files.told_flow(names=rn_files.STARTING_NAMES)
    assert heard(rn_files.held_flow(rn_files.HELD, None), told) == rn_files.held_flow(
        rn_files.HEARING, "hearing", rn_files.STARTING_NAMES
    )


def test_stages_told_once_the_flow_ended_open_it_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the next target's stages.
    When the hearing is heard.
    Then the flow holds those stages after the hearing given, the work standing in the hearing, as
    the way is settled with the user only as the work starts."""
    ended = rn_files.held_flow(rn_files.HELD, None)
    held = [{"stage": "hearing", "word": "given"}, {"stage": "development-and-tests"}]
    told = rn_files.told_flow([{"stage": "development-and-tests"}])
    assert heard(ended, told) == rn_files.held_flow(held, "hearing")


@pytest.mark.parametrize(
    "flow", [None, rn_files.standing_at("design")], ids=["no-flow-yet", "standing-in-a-stage"]
)
def test_stages_told_with_no_hearing_open_are_refused(flow: Any) -> None:
    """Given a work with no flow yet, or one whose flow stands in the design, and an aim's flow
    with stages.
    When the hearing is heard.
    Then Wrong is raised, as a flow under way keeps the stages that it took."""
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow([{"stage": "development-and-tests"}]))


@pytest.mark.parametrize(
    "stages",
    [
        [{"stage": "design"}, {"stage": "requirements"}],
        [{"stage": "design"}, {"stage": "design"}],
        [{"stage": "hearing"}, {"stage": "design"}],
        [{"stage": "design", "prototype": True}],
    ],
    ids=["out-of-order", "twice", "the-hearing", "prototype-elsewhere"],
)
def test_stages_that_the_basic_flow_cant_take_are_refused(stages: list[dict[str, Any]]) -> None:
    """Given a work whose flow holds the hearing alone, and an aim's flow whose stages leave the
    basic flow's order, name a stage twice, name the hearing among the stages chosen, or keep a
    prototype in a stage other than the requirements.
    When the hearing is heard.
    Then Wrong is raised, as the work's flow is the hearing with the stages chosen in the basic
    flow's order."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow(stages))
