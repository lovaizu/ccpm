from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering.due import due

ARCHITECTURE = {**rn_files.ARCHITECTURE, "next": "generator"}
SOFTWARE_DESIGN = {**rn_files.SOFTWARE_DESIGN, "next": "generator"}
AGREE = "agree\tthe purpose, the intent, or the way with the user"
COMMAND_DUE = f"start\t001\tgenerator\t{rn_files.TASKS[0]['name']}"
GUIDE_DUE = f"start\t002\tgenerator\t{rn_files.TASKS[1]['name']}"
DESIGN_DUE = f"start\t001\tgenerator\t{SOFTWARE_DESIGN['name']}"


def test_the_inception_is_due_while_it_waits_on_the_users_agreement() -> None:
    """Given a steering with no tree, whose flow holds the inception alone, its agreement awaited.
    When what's due is asked.
    Then the agreement is due."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    assert due(rn_files.flowing([], flow, with_ost=False), set()) == [AGREE]


def test_each_task_that_needs_nothing_is_due_to_make_whatever_its_phase() -> None:
    """Given a steering standing in the architecture, holding the software design's task, then the
    architecture's, neither needing anything.
    When what's due is asked.
    Then both are due to start, in their order, by id, with next role and name, with no line of the
    phase's own."""
    flow = rn_files.standing_at("architecture")
    held = rn_files.flowing([SOFTWARE_DESIGN, ARCHITECTURE], flow)
    assert due(held, set()) == [
        DESIGN_DUE,
        f"start\t002\tgenerator\t{ARCHITECTURE['name']}",
    ]


def test_a_task_that_lacks_a_need_waits_below_those_that_can_start() -> None:
    """Given a steering whose command needs what the guide gives and an answer of the user's, and
    whose guide needs nothing.
    When what's due is asked.
    Then the guide is due to start, then the command waits, with each thing it needs and the task
    that gives it, as each thing that's due takes one line, whatever breaks its words hold."""
    held = rn_files.steering()
    held["tasks"][0]["needs"] = [
        {"what": "the guide's words", "task": rn_files.GUIDE_ID},
        {"what": "the user's answer\non the printer"},
    ]
    assert due(held, set()) == [
        GUIDE_DUE,
        "waits\t001\tthe guide's words (from task 002); the user's answer on the printer",
    ]


def test_a_need_of_a_task_that_left_the_steering_is_met() -> None:
    """Given a steering whose command needs what the guide gave, the guide completed and gone.
    When what's due is asked.
    Then the command is due to start."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    held["tasks"][0]["needs"] = [{"what": "the guide's words", "task": rn_files.GUIDE_ID}]
    assert due(held, set()) == [COMMAND_DUE]


def test_a_task_whose_needs_arent_named_waits() -> None:
    """Given a steering that an older rn wrote, whose command names no needs.
    When what's due is asked.
    Then the command waits, saying that its needs aren't named yet."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    del held["tasks"][0]["needs"]
    line = "waits\t001\tits needs aren't named yet"
    assert due(held, set()) == [line]


def test_a_task_under_way_whose_needs_arent_named_is_due_to_its_next_role() -> None:
    """Given a steering that an older rn wrote, whose command is under way and names no needs.
    When what's due is asked.
    Then the command is due to start, as it had what it needs as it started."""
    held = rn_files.steering((rn_files.COMMAND_ID,))
    del held["tasks"][0]["needs"]
    assert due(held, {rn_files.COMMAND_ID}) == [COMMAND_DUE]


def test_the_inspection_is_due_beside_no_task_of_its_own() -> None:
    """Given a steering standing in the inspection, with a mend of its own left.
    When what's due is asked.
    Then the mend is due and the inspection isn't."""
    flow = rn_files.standing_at("inspection")
    mend = {**SOFTWARE_DESIGN, "phase": "inspection", "next": "fixer"}
    assert due(rn_files.flowing([mend], flow), set()) == [
        f"start\t001\tfixer\t{SOFTWARE_DESIGN['name']}",
    ]


def test_a_settled_inception_that_waits_for_the_plan_of_its_phases_is_not_due() -> None:
    """Given a steering at its inception, its phases settled, and a plan out.
    When what's due is asked.
    Then nothing is due, the inception neither, as nothing is left to settle in it."""
    flow = rn_files.held_flow(rn_files.HELD_AWAITING_PASS, "inception")
    assert (
        due(
            {
                **rn_files.flowing([], flow),
                "asked": ["A fact."],
                "running": [{"part": "decomposer"}],
            },
            set(),
        )
        == []
    )


def test_the_inception_is_due_beside_the_tasks_it_took() -> None:
    """Given a steering at its inception, holding the architecture's task.
    When what's due is asked.
    Then the agreement is due, then the task to start."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    assert due(rn_files.flowing([SOFTWARE_DESIGN], flow, with_ost=False), set()) == [
        AGREE,
        DESIGN_DUE,
    ]


def test_a_task_on_its_way_is_due_to_its_next_role() -> None:
    """Given a steering in the construction whose command waits on the orchestrator's weighing.
    When what's due is asked.
    Then the command is due to its weighing, then the guide to its generator."""
    held = rn_files.steering()
    held["tasks"][0]["next"] = "orchestrator"
    assert due(held, set()) == [
        f"weigh\t001\t{rn_files.TASKS[0]['name']}",
        GUIDE_DUE,
    ]


@pytest.mark.parametrize(
    ("at", "lines"),
    [
        ("inspection", ["start\tinspector", "start\tacceptance-tester"]),
        (None, ["merge\tpropose it to the user"]),
    ],
    ids=["inspection", "merge"],
)
def test_once_no_task_is_left_the_inspection_then_the_merge_is_due(
    at: str | None, lines: list[str]
) -> None:
    """Given a steering with no task left, standing in the inspection, its pass awaited, or with its
    flow ended.
    When what's due is asked.
    Then the inspector and the acceptance-tester, or the merge, are due, each part of the inspection
    due until it's signed, as the record can't tell whether it ended well."""
    flow = rn_files.standing_at(at)
    assert due(rn_files.flowing([], flow), set()) == lines


def test_a_fact_no_decomposer_was_started_with_makes_the_plan_due_first() -> None:
    """Given a steering at its inception with a fact that waits.
    When what's due is asked.
    Then the decomposer is due first, then the agreement."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    held = {**rn_files.flowing([], flow, with_ost=False), "facts": ["A fact."]}
    assert due(held, set()) == ["start\tdecomposer", AGREE]


def test_while_a_fact_waits_and_no_plan_is_out_only_a_task_under_way_is_due() -> None:
    """Given a steering with a fact that waits and no plan out, whose command is under way and
    whose guide isn't, both needing nothing.
    When what's due is asked.
    Then the decomposer is due, the command is due to start, and the guide waits for the plan."""
    held: dict[str, Any] = {**rn_files.steering(), "facts": ["A fact."]}
    assert due(held, {rn_files.COMMAND_ID}) == [
        "start\tdecomposer",
        COMMAND_DUE,
        "waits\t002\tthe plan",
    ]


def test_while_a_plan_is_out_each_task_that_the_last_plan_freed_is_due() -> None:
    """Given a steering with a plan out and a fact that came since, neither task under way.
    When what's due is asked.
    Then no decomposer is due, and both tasks are due to start."""
    held: dict[str, Any] = {
        **rn_files.steering(),
        "asked": ["A fact."],
        "running": [{"part": "decomposer"}],
        "facts": ["Another."],
    }
    assert due(held, set()) == [
        COMMAND_DUE,
        GUIDE_DUE,
    ]


def test_a_task_of_a_phase_that_the_flow_leaves_out_waits_for_the_plan() -> None:
    """Given a steering with a plan out, whose flow, agreed at its inception, leaves out the
    refactoring, holding the refactoring's task under way.
    When what's due is asked.
    Then the task waits for the plan."""
    phases = [each for each in rn_files.HELD_AWAITING_PASS if each["phase"] != "refactoring"]
    flow = rn_files.standing_at("architecture", phases=phases)
    held = {
        **rn_files.flowing([rn_files.REFACTORING], flow),
        "asked": ["A fact."],
        "running": [{"part": "decomposer"}],
    }
    assert due(held, {"001"}) == ["waits\t001\tthe plan"]


def test_while_a_plan_is_out_no_phase_is_said_due() -> None:
    """Given a steering standing in the inspection, its pass awaited, with no task, and a plan out.
    When what's due is asked.
    Then nothing is due, the inspection neither, as a phase inspected before its plan may lack what
    the plan adds to it."""
    flow = rn_files.standing_at("inspection")
    assert (
        due(
            {
                **rn_files.flowing([], flow),
                "asked": ["A fact."],
                "running": [{"part": "decomposer"}],
            },
            set(),
        )
        == []
    )


def test_a_decomposer_that_was_asked_and_runs_no_longer_is_due_again() -> None:
    """Given a steering whose decomposer was asked, with nothing running, as a stop or a failure cut
    it off.
    When what's due is asked.
    Then the decomposer is due first."""
    held = {**rn_files.steering(), "asked": ["A fact."]}
    assert due(held, set())[0] == "start\tdecomposer"
