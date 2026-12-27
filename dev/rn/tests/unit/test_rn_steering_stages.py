from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.stages import heard


def test_the_purpose_stages_start_makes_the_flow_of_the_purpose_stage_alone() -> None:
    """Given a work with no flow, and an aim's flow with the stages' names alone, before the
    language of the talk is settled.
    When the purpose stage is heard.
    Then the work's flow is the purpose stage alone, its agreement awaited, the work standing in it,
    with those names."""
    told = rn_files.told_flow(names=rn_files.STARTING_NAMES)
    assert heard(None, told) == rn_files.held_flow(
        rn_files.PURPOSE_OPEN, "purpose", rn_files.STARTING_NAMES
    )


def test_a_work_with_no_flow_and_no_flow_told_is_refused() -> None:
    """Given a work with no flow, and an aim with no flow.
    When the purpose stage is heard.
    Then Wrong is raised, as a work's steering begins with its flow at the purpose stage."""
    with pytest.raises(Wrong):
        heard(None, None)


def test_no_flow_told_keeps_the_flow_as_held() -> None:
    """Given a work standing in the architecture, and an aim with no flow.
    When the purpose stage is heard.
    Then the flow stays as held."""
    flow = rn_files.held_flow(rn_files.HELD, "architecture")
    assert heard(flow, None) == rn_files.held_flow(rn_files.HELD, "architecture")


def test_names_settled_in_the_purpose_stage_replace_the_names_it_started_with() -> None:
    """Given a work whose flow holds the purpose stage alone, awaited, in the starting names, and an
    aim's flow with the names in the language that the talk settled.
    When the purpose stage is heard.
    Then the flow holds the purpose stage alone, still awaited, with the settled names."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose", rn_files.STARTING_NAMES)
    assert heard(flow, rn_files.told_flow()) == rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")


def test_names_given_during_the_flow_rename_its_stages_where_it_stands() -> None:
    """Given a work standing in making and testing, in the starting names, and an aim's flow
    with the names alone.
    When the purpose stage is heard.
    Then the flow stands where it stood, with the names given, as a flow that hasn't ended takes
    no new purpose stage."""
    flow = rn_files.standing_at("making", names=rn_files.STARTING_NAMES)
    assert heard(flow, rn_files.told_flow()) == rn_files.standing_at("making")


def test_the_stages_agreed_at_the_purpose_stage_fill_its_flow() -> None:
    """Given a work whose flow holds the purpose stage alone, awaited, and an aim's flow with the
    basic flow whole.
    When the purpose stage is heard.
    Then the flow holds the purpose stage with its agreement given, then each chosen stage in order,
    the inspection alone awaiting a word, its pass, and the work still standing in the purpose
    stage."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    assert heard(flow, rn_files.told_flow(rn_files.CHOSEN)) == rn_files.held_flow(
        rn_files.HELD, "purpose"
    )


def test_a_flow_that_skips_stages_holds_only_those_chosen() -> None:
    """Given a work whose flow holds the purpose stage alone, and an aim's flow of the architecture,
    then the inspection.
    When the purpose stage is heard.
    Then the flow holds the purpose stage given, the architecture, and the inspection awaiting its
    pass."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    told = rn_files.told_flow([{"stage": "architecture"}, {"stage": "inspection"}])
    held = [
        {"stage": "purpose", "word": "given"},
        {"stage": "architecture"},
        {"stage": "inspection", "word": "awaited"},
    ]
    assert heard(flow, told) == rn_files.held_flow(held, "purpose")


def test_a_new_targets_purpose_opens_the_ended_flow_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the stages' names alone, as a new
    target's purpose stage starts.
    When the purpose stage is heard.
    Then the work's flow is the purpose stage alone in the ended one's place, its agreement awaited,
    the work standing in it, with those names."""
    told = rn_files.told_flow(names=rn_files.STARTING_NAMES)
    assert heard(rn_files.held_flow(rn_files.HELD, None), told) == rn_files.held_flow(
        rn_files.PURPOSE_OPEN, "purpose", rn_files.STARTING_NAMES
    )


def test_stages_told_once_the_flow_ended_open_it_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the next target's stages.
    When the purpose stage is heard.
    Then the flow holds those stages after the purpose stage given, the work standing in the purpose
    stage, as the way is settled with the user only as the work starts."""
    ended = rn_files.held_flow(rn_files.HELD, None)
    held = [
        {"stage": "purpose", "word": "given"},
        {"stage": "architecture"},
        {"stage": "inspection", "word": "awaited"},
    ]
    told = rn_files.told_flow([{"stage": "architecture"}, {"stage": "inspection"}])
    assert heard(ended, told) == rn_files.held_flow(held, "purpose")


@pytest.mark.parametrize(
    "flow", [None, rn_files.standing_at("architecture")], ids=["no-flow-yet", "standing-in-a-stage"]
)
def test_stages_told_with_no_purpose_open_are_refused(flow: Any) -> None:
    """Given a work with no flow yet, or one whose flow stands in the architecture, and an aim's
    flow with stages.
    When the purpose stage is heard.
    Then Wrong is raised, as a flow under way keeps the stages that it took."""
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow([{"stage": "making"}]))


@pytest.mark.parametrize(
    "stages",
    [
        [{"stage": "making"}, {"stage": "architecture"}],
        [{"stage": "architecture"}, {"stage": "architecture"}],
        [{"stage": "purpose"}, {"stage": "architecture"}],
        [{"stage": "making"}, {"stage": "inspection"}],
        [{"stage": "architecture"}, {"stage": "making"}],
    ],
    ids=["out-of-order", "twice", "the-purpose-stage", "no-architecture", "no-inspection"],
)
def test_stages_that_the_basic_flow_cant_take_are_refused(stages: list[dict[str, Any]]) -> None:
    """Given a work whose flow holds the purpose stage alone, and an aim's flow whose stages leave
    the basic flow's order, name a stage twice, name the purpose stage among the stages chosen, or
    skip the architecture or the inspection.
    When the purpose stage is heard.
    Then Wrong is raised, as the work's flow is the purpose stage with the stages chosen in the
    basic flow's order, from the architecture to the inspection."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow(stages))
