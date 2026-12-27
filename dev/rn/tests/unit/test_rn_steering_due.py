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


def test_each_task_that_needs_nothing_is_due_to_make_whatever_its_stage() -> None:
    """Given a steering standing in the requirements, holding the design's task, then the
    requirements' task, neither needing anything.
    When what's due is asked.
    Then both are due to make, in their order, by id, with kind and next role, then the line, with
    no line of the stage's own."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([DESIGN, ARCHITECTURE], flow)
    assert due(held) == [
        "make\t001\tsoftware-design\tgenerator",
        "make\t002\tarchitecture\tgenerator",
        where.line(flow),
    ]


def test_a_task_that_lacks_a_need_waits_below_those_that_can_start() -> None:
    """Given a steering whose command needs what the guide gives and an answer of the user's, and
    whose guide needs nothing.
    When what's due is asked.
    Then the guide is due to make, then the command waits, with each thing it needs and the task
    that gives it, then the question of which part of a waiting task can start, then the line."""
    held = rn_files.steering()
    held["tasks"][0]["needs"] = [
        {"what": "the guide's words", "task": rn_files.GUIDE_ID},
        {"what": "the user's answer\non the printer"},
    ]
    assert due(held) == [
        "make\t002\treadme\tgenerator",
        "waits\t001\tthe guide's words (from task 002); the user's answer on the printer",
        rn_files.PART,
        where.line(held["flow"]),
    ]


def test_a_need_of_a_task_that_left_the_steering_is_met() -> None:
    """Given a steering whose command needs what the guide gave, the guide completed and gone.
    When what's due is asked.
    Then the command is due to make."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    held["tasks"][0]["needs"] = [{"what": "the guide's words", "task": rn_files.GUIDE_ID}]
    assert due(held) == ["make\t001\tcode\tgenerator", where.line(held["flow"])]


def test_a_task_whose_needs_arent_named_waits() -> None:
    """Given a steering that an older rn wrote, whose command names no needs.
    When what's due is asked.
    Then the command waits, saying that its needs aren't named yet, then the question of its
    part, then the line."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    del held["tasks"][0]["needs"]
    line = "waits\t001\tits needs aren't named yet"
    assert due(held) == [line, rn_files.PART, where.line(held["flow"])]


def test_a_stage_with_no_task_says_its_line_before_the_later_stages_tasks() -> None:
    """Given a steering standing in the requirements, their word awaited, with no task of theirs,
    and a task of the design that needs nothing.
    When what's due is asked.
    Then the hand-over is due, then the design's task, then the line."""
    flow = rn_files.standing_at("requirements")
    assert due(rn_files.flowing([DESIGN], flow)) == [
        "hand-over\trequirements",
        "make\t001\tsoftware-design\tgenerator",
        where.line(flow),
    ]


def test_the_hearing_is_due_beside_the_tasks_it_took() -> None:
    """Given a steering at its hearing, holding the design's task.
    When what's due is asked.
    Then the hearing is due, then the task to make, then the line."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([DESIGN], flow, with_ost=False)) == [
        "hear",
        "make\t001\tsoftware-design\tgenerator",
        where.line(flow),
    ]


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering in development and tests whose command waits on the orchestrator's
    weighing.
    When what's due is asked.
    Then the command is due to its weighing, then the guide to its generator, then the line."""
    held = rn_files.steering()
    held["tasks"][0]["next"] = "orchestrator"
    assert due(held) == [
        f"make\t{rn_files.COMMAND_ID}\tcode\torchestrator",
        f"make\t{rn_files.GUIDE_ID}\treadme\tgenerator",
        where.line(held["flow"]),
    ]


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
