from __future__ import annotations

from typing import Any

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
    assert due(rn_files.flowing([], flow, with_ost=False), set()) == ["hear", where.line(flow)]


def test_each_task_that_needs_nothing_is_due_to_make_whatever_its_stage() -> None:
    """Given a steering standing in the requirements, holding the design's task, then the
    requirements' task, neither needing anything.
    When what's due is asked.
    Then both are due to make, in their order, by id, with kind and next role, then the line, with
    no line of the stage's own."""
    flow = rn_files.standing_at("requirements")
    held = rn_files.flowing([DESIGN, ARCHITECTURE], flow)
    assert due(held, set()) == [
        "make\t001\tsoftware-design\tgenerator",
        "make\t002\tarchitecture\tgenerator",
        where.line(flow),
    ]


def test_a_task_that_lacks_a_need_waits_below_those_that_can_start() -> None:
    """Given a steering whose command needs what the guide gives and an answer of the user's, and
    whose guide needs nothing.
    When what's due is asked.
    Then the guide is due to make, then the command waits, with each thing it needs and the task
    that gives it, then the line."""
    held = rn_files.steering()
    held["tasks"][0]["needs"] = [
        {"what": "the guide's words", "task": rn_files.GUIDE_ID},
        {"what": "the user's answer\non the printer"},
    ]
    assert due(held, set()) == [
        "make\t002\treadme\tgenerator",
        "waits\t001\tthe guide's words (from task 002); the user's answer on the printer",
        where.line(held["flow"]),
    ]


def test_a_need_of_a_task_that_left_the_steering_is_met() -> None:
    """Given a steering whose command needs what the guide gave, the guide completed and gone.
    When what's due is asked.
    Then the command is due to make."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    held["tasks"][0]["needs"] = [{"what": "the guide's words", "task": rn_files.GUIDE_ID}]
    assert due(held, set()) == ["make\t001\tcode\tgenerator", where.line(held["flow"])]


def test_a_task_whose_needs_arent_named_waits() -> None:
    """Given a steering that an older rn wrote, whose command names no needs.
    When what's due is asked.
    Then the command waits, saying that its needs aren't named yet."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    del held["tasks"][0]["needs"]
    line = "waits\t001\tits needs aren't named yet"
    assert due(held, set()) == [line, where.line(held["flow"])]


def test_a_task_under_way_whose_needs_arent_named_is_due_to_its_next_role() -> None:
    """Given a steering that an older rn wrote, whose command is under way and names no needs.
    When what's due is asked.
    Then the command is due to make."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    del held["tasks"][0]["needs"]
    want = ["make\t001\tcode\tgenerator", where.line(held["flow"])]
    assert due(held, {rn_files.COMMAND_ID}) == want


def test_a_stage_with_no_task_says_its_line_before_the_later_stages_tasks() -> None:
    """Given a steering standing in the requirements, their word awaited, with no task of theirs,
    and a task of the design that needs nothing.
    When what's due is asked.
    Then the hand-over is due, then the design's task, then the line."""
    flow = rn_files.standing_at("requirements")
    assert due(rn_files.flowing([DESIGN], flow), set()) == [
        "hand-over\trequirements",
        "make\t001\tsoftware-design\tgenerator",
        where.line(flow),
    ]


def test_the_hearing_is_due_beside_the_tasks_it_took() -> None:
    """Given a steering at its hearing, holding the design's task.
    When what's due is asked.
    Then the hearing is due, then the task to make, then the line."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    assert due(rn_files.flowing([DESIGN], flow, with_ost=False), set()) == [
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
    assert due(held, set()) == [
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
    assert due(rn_files.flowing([], flow), set()) == [line, where.line(flow)]


def test_a_fact_no_planner_was_started_with_makes_the_plan_due_first() -> None:
    """Given a steering at its hearing with a fact that waits.
    When what's due is asked.
    Then the plan is due first, then the hearing, then the line."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    held = {**rn_files.flowing([], flow, with_ost=False), "facts": ["A fact."]}
    assert due(held, set()) == ["plan", "hear", where.line(flow)]


def test_while_a_fact_waits_and_no_plan_is_out_only_a_task_under_way_is_due() -> None:
    """Given a steering with a fact that waits and no plan out, whose command is under way and
    whose guide isn't, both needing nothing.
    When what's due is asked.
    Then the plan is due, the command is due to make, and the guide waits for the plan."""
    held: dict[str, Any] = {**rn_files.steering(), "facts": ["A fact."]}
    assert due(held, {rn_files.COMMAND_ID}) == [
        "plan",
        "make\t001\tcode\tgenerator",
        "waits\t002\tthe plan",
        where.line(held["flow"]),
    ]


def test_while_a_plan_is_out_each_task_that_the_last_plan_freed_is_due() -> None:
    """Given a steering with a plan out and a fact that came since, neither task under way.
    When what's due is asked.
    Then no plan is due, and both tasks are due to make."""
    held: dict[str, Any] = {**rn_files.steering(), "asked": ["A fact."], "facts": ["Another."]}
    assert due(held, set()) == [
        "make\t001\tcode\tgenerator",
        "make\t002\treadme\tgenerator",
        where.line(held["flow"]),
    ]


def test_a_task_of_a_stage_that_the_flow_leaves_out_waits_for_the_plan() -> None:
    """Given a steering with a plan out, whose flow, agreed at its hearing, leaves out the design,
    holding the design's task under way.
    When what's due is asked.
    Then the task waits for the plan."""
    stages = [each for each in rn_files.HELD if each["stage"] != "design"]
    flow = rn_files.standing_at("requirements", stages=stages)
    held = {**rn_files.flowing([rn_files.DESIGN], flow), "asked": ["A fact."]}
    assert due(held, {"001"}) == ["waits\t001\tthe plan", where.line(flow)]


def test_what_the_plan_says_ends_the_work_comes_before_the_line() -> None:
    """Given a steering with no task left, whose last plan said what ends the work, over lines.
    When what's due is asked.
    Then it's on one line, before the line for the user."""
    flow = rn_files.standing_at("inspection", "awaited")
    held = {**rn_files.flowing([], flow), "end": "Your answer\ndecides it."}
    assert due(held, set()) == ["inspect", "end\tYour answer decides it.", where.line(flow)]


def test_while_a_plan_is_out_no_stage_is_said_due() -> None:
    """Given a steering standing in the requirements, their word awaited, with no task, and a plan
    out.
    When what's due is asked.
    Then no hand-over is due, only the line."""
    flow = rn_files.standing_at("requirements")
    assert due({**rn_files.flowing([], flow), "asked": ["A fact."]}, set()) == [where.line(flow)]
