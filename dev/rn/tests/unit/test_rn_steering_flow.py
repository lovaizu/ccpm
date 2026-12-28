from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.flow import advanced, phased, signed

MEND = {
    "task": "Print the total with two decimals.",
    "kind": "code",
    "phase": "architecture",
    "next": "fixer",
}
COMMAND = {**rn_files.TASKS[0], "phase": "construction", "next": "generator"}
REFACTORING = {**rn_files.REFACTORING, "next": "refactorer"}
SOFTWARE_DESIGN = {**rn_files.SOFTWARE_DESIGN, "next": "generator"}


def standing(
    at: str | None,
    word: str | None = None,
    tasks: list[dict[str, Any]] | None = None,
    phases: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return rn_files.flowing(tasks or [], rn_files.standing_at(at, word, phases))


def test_a_mend_of_an_ended_phase_goes_in_the_phase_where_the_work_stands() -> None:
    """Given a work standing in the construction, and tasks given to a mend in the design, which
    ended, and to the refactoring, after it.
    When the tasks are phased.
    Then the mend belongs to the construction, as the work never moves back, and the
    refactoring's task stays in the refactoring, as a mend alone takes the work back to no ended
    phase."""
    steering = standing("construction", tasks=[MEND, REFACTORING])
    assert phased(steering) == standing(
        "construction",
        tasks=[{**MEND, "phase": "construction"}, REFACTORING],
    )


@pytest.mark.parametrize(
    ("at", "task"),
    [("architecture", REFACTORING), (None, MEND)],
    ids=["a-phase-the-flow-skips", "the-flow-ended"],
)
def test_a_task_that_no_phase_of_the_flow_can_hold_is_refused(
    at: str | None, task: dict[str, Any]
) -> None:
    """Given a task in the refactoring, which the flow skips, while the work stands in the
    architecture; or a task given once the flow has ended.
    When the tasks are phased.
    Then Wrong is raised, as each task belongs to one phase of the flow, and a target added after
    the inspection opens the flow anew."""
    phases = [each for each in rn_files.HELD_AWAITING_PASS if each["phase"] != "refactoring"]
    steering = standing(at, tasks=[task], phases=phases)
    with pytest.raises(Wrong):
        phased(steering)


def test_the_inception_takes_tasks_of_the_phases_after_it() -> None:
    """Given a work whose flow holds the inception alone, its phases not yet agreed, and tasks in
    the architecture and in the construction.
    When the tasks are phased.
    Then each keeps its phase, as its phases aren't settled yet."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering = rn_files.flowing([SOFTWARE_DESIGN, COMMAND], flow)
    assert phased(steering) == steering


def test_a_task_of_the_inception_itself_is_refused() -> None:
    """Given a work at its inception, and a task given the inception as its phase.
    When the tasks are phased.
    Then Wrong is raised, as the inception is the orchestrator's alone."""
    task = {**COMMAND, "phase": "inception"}
    steering = rn_files.flowing([task], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"))
    with pytest.raises(Wrong, match="names the inception, which is the orchestrator's alone"):
        phased(steering)


def test_an_inspection_that_awaits_its_pass_is_signed() -> None:
    """Given a work standing in the inspection, its pass awaited.
    When it's signed.
    Then the pass is given, and the work still stands there, as steering moves it on."""
    assert signed(standing("inspection")) == standing("inspection", "given")


@pytest.mark.parametrize(
    "at",
    ["inception", "construction", None],
    ids=["the-inception", "a-phase-that-waits-on-no-word", "the-flow-ended"],
)
def test_a_work_that_awaits_no_pass_is_not_signed(at: str | None) -> None:
    """Given a work standing in the inception, which an aim's phases end, in the construction,
    which ends with its last task, or with its flow ended.
    When it's signed.
    Then Wrong is raised."""
    with pytest.raises(Wrong):
        signed(standing(at))


def test_the_inception_awaiting_its_agreement_holds_the_work() -> None:
    """Given a work whose flow holds the inception alone, its agreement awaited.
    When the work is moved.
    Then it stands in the inception still."""
    steering = rn_files.flowing([], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"), False)
    assert advanced(steering) == steering


def test_the_agreed_inception_moves_the_work_to_its_flows_next_phase() -> None:
    """Given a work standing in the inception, its agreement given, with a task in the
    architecture.
    When the work is moved.
    Then it stands in the architecture."""
    architecture = {**rn_files.ARCHITECTURE, "next": "generator"}
    steering = standing("inception", "given", tasks=[architecture])
    assert advanced(steering) == standing("architecture", tasks=[architecture])


def test_the_inspections_pass_ends_the_flow() -> None:
    """Given a work standing in the inspection, its pass given, with no task left.
    When the work is moved.
    Then its flow has ended, standing in no phase."""
    assert advanced(standing("inspection", "given")) == standing(None)


def test_a_phase_with_a_task_left_holds_the_work() -> None:
    """Given a work standing in the construction with a task left.
    When the work is moved.
    Then it stands in the construction still."""
    steering = standing("construction", tasks=[COMMAND])
    assert advanced(steering) == steering


def test_the_work_moves_past_each_phase_with_nothing_to_make() -> None:
    """Given a work standing in the architecture, with no task in any phase.
    When the work is moved.
    Then it stands in the inspection, its pass awaited, with no word of the user's in between."""
    assert advanced(standing("architecture")) == standing("inspection")


@pytest.mark.parametrize(
    "waiting",
    [{"asked": ["A fact."]}, {"redesign": {"asked": ["A fact."]}}],
    ids=["a-plan-out", "a-design-out"],
)
def test_the_settled_inception_is_passed_while_a_plan_or_a_design_is_out(
    waiting: dict[str, Any],
) -> None:
    """Given a work whose inception is settled, with a plan or a design out.
    When the work is moved.
    Then it stands in the architecture, and no further, though no task is there yet."""
    held = {**standing("inception", "given"), **waiting}
    assert advanced(held) == {**standing("architecture"), **waiting}
