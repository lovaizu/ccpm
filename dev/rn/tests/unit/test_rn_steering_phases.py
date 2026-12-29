from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.phases import heard


def test_the_inceptions_start_makes_the_flow_of_the_inception_alone() -> None:
    """Given a work with no flow, and an aim's flow with the language alone.
    When the inception is heard.
    Then the work's flow is the inception alone, its agreement awaited, the work standing in it,
    with that language."""
    told = rn_files.told_flow(language="en")
    assert heard(None, told) == rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")


def test_a_work_with_no_flow_and_no_flow_told_is_refused() -> None:
    """Given a work with no flow, and an aim with no flow.
    When the inception is heard.
    Then Wrong is raised, as a work's steering begins with its flow at the inception."""
    with pytest.raises(Wrong):
        heard(None, None)


def test_no_flow_told_keeps_the_flow_as_held() -> None:
    """Given a work standing in the architecture, and an aim with no flow.
    When the inception is heard.
    Then the flow stays as held."""
    flow = rn_files.held_flow(rn_files.HELD_AWAITING_PASS, "architecture")
    assert heard(flow, None) == rn_files.held_flow(rn_files.HELD_AWAITING_PASS, "architecture")


def test_names_settled_in_the_inception_replace_the_names_it_started_with() -> None:
    """Given a work whose flow holds the inception alone, awaited, in English, and an aim's flow in
    another language that the talk settled.
    When the inception is heard.
    Then the flow holds the inception alone, still awaited, with that language."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")
    assert heard(flow, rn_files.told_flow()) == rn_files.held_flow(
        rn_files.INCEPTION_OPEN, "inception"
    )


def test_names_given_during_the_flow_rename_its_phases_where_it_stands() -> None:
    """Given a work standing in the construction, in English, and an aim's flow with another
    language alone.
    When the inception is heard.
    Then the flow stands where it stood, with the language given, as a flow that hasn't ended takes
    no new inception."""
    flow = rn_files.standing_at("construction", language="en")
    assert heard(flow, rn_files.told_flow()) == rn_files.standing_at("construction")


def test_the_phases_agreed_at_the_inception_fill_its_flow() -> None:
    """Given a work whose flow holds the inception alone, awaited, and an aim's flow with the
    basic flow whole.
    When the inception is heard.
    Then the flow holds the inception with its agreement given, then each chosen phase in order,
    the inspection alone awaiting a word, its pass, and the work still standing in the purpose
    phase."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    assert heard(flow, rn_files.told_flow(rn_files.CHOSEN)) == rn_files.held_flow(
        rn_files.HELD_AWAITING_PASS, "inception"
    )


def test_a_flow_that_skips_phases_holds_only_those_chosen() -> None:
    """Given a work whose flow holds the inception alone, and an aim's flow of the architecture,
    then the inspection.
    When the inception is heard.
    Then the flow holds the inception given, the architecture, and the inspection awaiting its
    pass."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    told = rn_files.told_flow([{"phase": "architecture"}, {"phase": "inspection"}])
    held = [
        {"phase": "inception", "word": "given"},
        {"phase": "architecture"},
        {"phase": "inspection", "word": "awaited"},
    ]
    assert heard(flow, told) == rn_files.held_flow(held, "inception")


def test_a_new_targets_inception_opens_the_ended_flow_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the language alone, as a new
    target's inception starts.
    When the inception is heard.
    Then the work's flow is the inception alone in the ended one's place, its agreement awaited, the
    work standing in it, with that language."""
    told = rn_files.told_flow(language="en")
    assert heard(rn_files.held_flow(rn_files.HELD_AWAITING_PASS, None), told) == rn_files.held_flow(
        rn_files.INCEPTION_OPEN, "inception", "en"
    )


def test_phases_told_once_the_flow_ended_open_it_anew() -> None:
    """Given a work whose flow has ended, and an aim's flow with the next target's phases.
    When the inception is heard.
    Then the flow holds those phases after the inception given, the work standing in the purpose
    phase, as the way is settled with the user only as the work starts."""
    ended = rn_files.held_flow(rn_files.HELD_AWAITING_PASS, None)
    held = [
        {"phase": "inception", "word": "given"},
        {"phase": "architecture"},
        {"phase": "inspection", "word": "awaited"},
    ]
    told = rn_files.told_flow([{"phase": "architecture"}, {"phase": "inspection"}])
    assert heard(ended, told) == rn_files.held_flow(held, "inception")


@pytest.mark.parametrize(
    "flow", [None, rn_files.standing_at("architecture")], ids=["no-flow-yet", "standing-in-a-phase"]
)
def test_phases_told_with_no_inception_open_are_refused(flow: Any) -> None:
    """Given a work with no flow yet, or one whose flow stands in the architecture, and an aim's
    flow with phases.
    When the inception is heard.
    Then Wrong is raised, as a flow under way keeps the phases that it took."""
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow([{"phase": "construction"}]))


@pytest.mark.parametrize(
    "phases",
    [
        [{"phase": "construction"}, {"phase": "architecture"}],
        [{"phase": "architecture"}, {"phase": "architecture"}],
        [{"phase": "inception"}, {"phase": "architecture"}],
        [{"phase": "construction"}, {"phase": "inspection"}],
        [{"phase": "architecture"}, {"phase": "construction"}],
    ],
    ids=["out-of-order", "twice", "the-inception", "no-architecture", "no-inspection"],
)
def test_phases_that_the_basic_flow_cant_take_are_refused(phases: list[dict[str, Any]]) -> None:
    """Given a work whose flow holds the inception alone, and an aim's flow whose phases leave
    the basic flow's order, name a phase twice, name the inception among the phases chosen, or
    skip the architecture or the inspection.
    When the inception is heard.
    Then Wrong is raised, as the work's flow is the inception with the phases chosen in the
    basic flow's order, from the architecture to the inspection."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    with pytest.raises(Wrong):
        heard(flow, rn_files.told_flow(phases))


def test_a_new_targets_phases_keep_no_way_of_the_ended_flow() -> None:
    """Given a work whose flow has ended, holding the way agreed for it, and an aim's flow with the
    next target's phases.
    When the inception is heard.
    Then the flow holds no way, as a new target has its own."""
    way = {"what": "A command.", "why": "It's the least that does."}
    ended = {**rn_files.held_flow(rn_files.HELD_AWAITING_PASS, None), "way": way}
    told = rn_files.told_flow([{"phase": "architecture"}, {"phase": "inspection"}])
    assert "way" not in heard(ended, told)
