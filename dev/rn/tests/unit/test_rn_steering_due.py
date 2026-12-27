from __future__ import annotations

import pytest
import rn_files
from steering import where
from steering.due import due

ARCHITECTURE = {**rn_files.ARCHITECTURE, "next": "generator"}
DESIGN = {**rn_files.DESIGN, "next": "generator"}


def test_the_hearing_is_due_while_it_waits_on_the_users_agreement() -> None:
    """Given a steering with no tree, whose flow holds the hearing alone, its agreement awaited.
    When what's due is asked.
    Then the hearing is due, then the line for the user that the flow builds."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([], flow, with_ost=False)) == ["hear", where.line(flow)]


def test_each_task_that_waits_for_nothing_is_due_to_make_whatever_its_stage() -> None:
    """Given a steering standing in the requirements, holding the design's task, then the
    requirements' task, neither waiting for anything.
    When what's due is asked.
    Then both are due to make, in the steering's order, then the line."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([DESIGN, ARCHITECTURE], flow)
    assert due(held) == [
        "make\t001\tsoftware-design\tgenerator",
        "make\t002\tarchitecture\tgenerator",
        where.line(flow),
    ]


def test_each_task_that_waits_is_listed_with_what_it_waits_for_after_those_due() -> None:
    """Given a steering in the requirements whose design waits for the architecture and for the
    user's word, and whose architecture waits for nothing, the design held first.
    When what's due is asked.
    Then the architecture is due to make, then the design waits, with each thing it waits for,
    then the line."""
    flow = rn_files.standing_at("requirements")
    design = {**DESIGN, "waits_for": ["002", "the user's word on the total"]}
    held = rn_files.flowing([design, ARCHITECTURE], flow)
    assert due(held) == [
        "make\t002\tarchitecture\tgenerator",
        "wait\t001\tsoftware-design\t002\tthe user's word on the total",
        where.line(flow),
    ]


def test_a_stage_whose_every_task_waits_gives_no_word_of_its_own() -> None:
    """Given a steering in the requirements, their word awaited, whose one task waits for a
    measurement.
    When what's due is asked.
    Then the task waits, with no hand-over, then the line."""
    flow = rn_files.standing_at("requirements", "awaited")
    held = rn_files.flowing([{**ARCHITECTURE, "waits_for": ["a measurement"]}], flow)
    assert due(held) == ["wait\t001\tarchitecture\ta measurement", where.line(flow)]


def test_a_later_stages_task_stands_beside_the_word_of_a_stage_with_none() -> None:
    """Given a steering in the requirements, their word awaited, with no task of theirs left and
    the design's task waiting for nothing.
    When what's due is asked.
    Then the requirements' hand-over is due, then the design's task to make, then the line."""
    flow = rn_files.standing_at("requirements", "awaited")
    held = rn_files.flowing([DESIGN], flow)
    assert due(held) == [
        "hand-over\trequirements",
        "make\t001\tsoftware-design\tgenerator",
        where.line(flow),
    ]


def test_an_open_hearing_stays_due_beside_its_tasks() -> None:
    """Given a steering at an open hearing with no tree, holding a task that waits for nothing and
    one that waits for it.
    When what's due is asked.
    Then the hearing is due, then the first task to make, then the second waiting, then the
    line."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    design = {**DESIGN, "waits_for": ["001"]}
    held = rn_files.flowing([ARCHITECTURE, design], flow, with_ost=False)
    assert due(held) == [
        "hear",
        "make\t001\tarchitecture\tgenerator",
        "wait\t002\tsoftware-design\t001",
        where.line(flow),
    ]


def test_an_awaited_thing_told_on_several_lines_stays_on_its_tasks_line() -> None:
    """Given a steering whose task waits for words that hold a line break and a tab.
    When what's due is asked.
    Then the task's line holds them as one field, its spaces single."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([{**ARCHITECTURE, "waits_for": ["the word\n\ton it"]}], flow)
    assert due(held)[0] == "wait\t001\tarchitecture\tthe word on it"


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering in development and tests whose command waits on the orchestrator's
    weighing.
    When what's due is asked.
    Then the command is due to its weighing, then the guide to its generator, then the line."""
    held = rn_files.steering()
    held["tasks"][0]["next"] = "orchestrator"
    line = f"make\t{rn_files.COMMAND_ID}\tcode\torchestrator"
    guide = f"make\t{rn_files.GUIDE_ID}\treadme\tgenerator"
    assert due(held) == [line, guide, where.line(held["flow"])]


@pytest.mark.parametrize(
    ("at", "word", "line"),
    [
        ("requirements", "awaited", "hand-over\trequirements"),
        ("development-and-tests", "handed", "waiting\tdevelopment-and-tests"),
        ("inspection", "awaited", "inspect"),
        (None, None, "ended"),
    ],
    ids=["hand-over", "waiting", "inspect", "ended"],
)
def test_once_no_task_is_left_in_the_stage_its_word_says_whats_due(
    at: str | None, word: str | None, line: str
) -> None:
    """Given a steering with no task left, standing in the requirements, their word awaited; in
    development and tests, what they made in the user's hands; in the inspection, its pass
    awaited; or with its flow ended.
    When what's due is asked.
    Then the stage's hand-over, the user's word on it, the inspection, or the flow's end is due,
    then the line."""
    flow = rn_files.standing_at(at, word)
    assert due(rn_files.flowing([], flow)) == [line, where.line(flow)]
