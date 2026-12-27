from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering import where
from steering.due import due

ARCHITECTURE = {**rn_files.ARCHITECTURE, "next": "generator"}
SOFTWARE_DESIGN = {**rn_files.SOFTWARE_DESIGN, "next": "generator"}


def test_the_purpose_stage_is_due_while_it_waits_on_the_users_agreement() -> None:
    """Given a steering with no tree, whose flow holds the purpose stage alone, its agreement
    awaited.
    When what's due is asked.
    Then the purpose stage is due, then the line for the user that the flow builds."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    assert due(rn_files.flowing([], flow, with_ost=False), set()) == ["purpose", where.line(flow)]


def test_each_task_that_needs_nothing_is_due_to_make_whatever_its_stage() -> None:
    """Given a steering standing in the architecture, holding the software design's task, then
    the architecture's, neither needing anything.
    When what's due is asked.
    Then both are due to make, in their order, by id, with kind and next role, then the line, with
    no line of the stage's own."""
    flow = rn_files.standing_at("architecture")
    held = rn_files.flowing([SOFTWARE_DESIGN, ARCHITECTURE], flow)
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


def test_the_inspection_is_due_beside_no_task_of_its_own() -> None:
    """Given a steering standing in the inspection, with a mend of its own left.
    When what's due is asked.
    Then the mend is due and the inspection isn't, then the line."""
    flow = rn_files.standing_at("inspection")
    mend = {**SOFTWARE_DESIGN, "stage": "inspection", "next": "fixer"}
    assert due(rn_files.flowing([mend], flow), set()) == [
        "make\t001\tsoftware-design\tfixer",
        where.line(flow),
    ]


def test_a_settled_purpose_stage_that_waits_for_the_plan_of_its_stages_is_not_due() -> None:
    """Given a steering at its purpose stage, its stages settled, and a plan out.
    When what's due is asked.
    Then the purpose stage isn't due, only the line, as nothing is left to settle in it."""
    flow = rn_files.held_flow(rn_files.HELD, "purpose")
    assert due({**rn_files.flowing([], flow), "asked": ["A fact."]}, set()) == [where.line(flow)]


def test_the_purpose_stage_is_due_beside_the_tasks_it_took() -> None:
    """Given a steering at its purpose stage, holding the architecture's task.
    When what's due is asked.
    Then the purpose stage is due, then the task to make, then the line."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    assert due(rn_files.flowing([SOFTWARE_DESIGN], flow, with_ost=False), set()) == [
        "purpose",
        "make\t001\tsoftware-design\tgenerator",
        where.line(flow),
    ]


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering in making and testing whose command waits on the orchestrator's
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
    ("at", "line"),
    [("inspection", "inspect"), (None, "ended")],
    ids=["inspect", "ended"],
)
def test_once_no_task_is_left_the_inspection_then_the_end_is_due(at: str | None, line: str) -> None:
    """Given a steering with no task left, standing in the inspection, its pass awaited, or with
    its flow ended.
    When what's due is asked.
    Then the inspection, or the flow's end, is due, then the line."""
    flow = rn_files.standing_at(at)
    assert due(rn_files.flowing([], flow), set()) == [line, where.line(flow)]


def test_a_fact_no_planner_was_started_with_makes_the_plan_due_first() -> None:
    """Given a steering at its purpose stage with a fact that waits.
    When what's due is asked.
    Then the plan is due first, then the purpose stage, then the line."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    held = {**rn_files.flowing([], flow, with_ost=False), "facts": ["A fact."]}
    assert due(held, set()) == ["plan", "purpose", where.line(flow)]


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
    """Given a steering with a plan out, whose flow, agreed at its purpose stage, leaves out the
    refactoring, holding the refactoring's task under way.
    When what's due is asked.
    Then the task waits for the plan."""
    stages = [each for each in rn_files.HELD if each["stage"] != "refactoring"]
    flow = rn_files.standing_at("architecture", stages=stages)
    held = {**rn_files.flowing([rn_files.REFACTORING], flow), "asked": ["A fact."]}
    assert due(held, {"001"}) == ["waits\t001\tthe plan", where.line(flow)]


def test_what_the_plan_says_ends_the_work_comes_before_the_line() -> None:
    """Given a steering with no task left, whose last plan said what ends the work, over lines.
    When what's due is asked.
    Then it's on one line, before the line for the user."""
    flow = rn_files.standing_at("inspection", "awaited")
    held = {**rn_files.flowing([], flow), "end": "Your answer\ndecides it."}
    assert due(held, set()) == ["inspect", "end\tYour answer decides it.", where.line(flow)]


def test_while_a_plan_is_out_no_stage_is_said_due() -> None:
    """Given a steering standing in the inspection, its pass awaited, with no task, and a plan out.
    When what's due is asked.
    Then no inspection is due, only the line."""
    flow = rn_files.standing_at("inspection")
    assert due({**rn_files.flowing([], flow), "asked": ["A fact."]}, set()) == [where.line(flow)]
