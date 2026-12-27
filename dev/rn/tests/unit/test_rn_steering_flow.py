from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.flow import moved, signed, staged

MEND = {
    "task": "Print the total with two decimals.",
    "kind": "code",
    "stage": "architecture",
    "next": "fixer",
}
COMMAND = {**rn_files.TASKS[0], "stage": "making", "next": "generator"}
REFACTORING = {**rn_files.REFACTORING, "next": "refactorer"}
SOFTWARE_DESIGN = {**rn_files.SOFTWARE_DESIGN, "next": "generator"}


def standing(
    at: str | None,
    word: str | None = None,
    tasks: list[dict[str, Any]] | None = None,
    stages: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return rn_files.flowing(tasks or [], rn_files.standing_at(at, word, stages))


def test_a_mend_of_an_ended_stage_goes_in_the_stage_where_the_work_stands() -> None:
    """Given a work standing in making and testing, and tasks given to a mend in the
    design, which ended, and to the refactoring, after it.
    When the tasks are staged.
    Then the mend belongs to making and testing, as the work never moves back, and the
    refactoring's task stays in the refactoring."""
    steering = standing("making", tasks=[MEND, REFACTORING])
    assert staged(steering) == standing(
        "making",
        tasks=[{**MEND, "stage": "making"}, REFACTORING],
    )


@pytest.mark.parametrize(
    ("at", "task"),
    [("architecture", REFACTORING), (None, MEND)],
    ids=["a-stage-the-flow-skips", "the-flow-ended"],
)
def test_a_task_that_no_stage_of_the_flow_can_hold_is_refused(
    at: str | None, task: dict[str, Any]
) -> None:
    """Given a task in the refactoring, which the flow skips, while the work stands in the
    architecture; or a task given once the flow has ended.
    When the tasks are staged.
    Then Wrong is raised, as each task belongs to one stage of the flow, and a target added after
    the inspection opens the flow anew."""
    stages = [each for each in rn_files.HELD if each["stage"] != "refactoring"]
    steering = standing(at, tasks=[task], stages=stages)
    with pytest.raises(Wrong):
        staged(steering)


def test_the_purpose_stage_takes_tasks_of_the_stages_after_it() -> None:
    """Given a work whose flow holds the purpose stage alone, its stages not yet agreed, and tasks
    in the architecture and in making and testing.
    When the tasks are staged.
    Then each keeps its stage."""
    flow = rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")
    steering = rn_files.flowing([SOFTWARE_DESIGN, COMMAND], flow)
    assert staged(steering) == steering


def test_a_task_of_the_purpose_stage_itself_is_refused() -> None:
    """Given a work at its purpose stage, and a task given the purpose stage as its stage.
    When the tasks are staged.
    Then Wrong is raised, as the purpose stage is the orchestrator's alone."""
    task = {**COMMAND, "stage": "purpose"}
    steering = rn_files.flowing([task], rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose"))
    with pytest.raises(Wrong, match="names the purpose stage, which is the orchestrator's alone"):
        staged(steering)


def test_an_inspection_that_awaits_its_pass_is_signed() -> None:
    """Given a work standing in the inspection, its pass awaited.
    When it's signed.
    Then the pass is given, and the work still stands there, as steering moves it on."""
    assert signed(standing("inspection")) == standing("inspection", "given")


@pytest.mark.parametrize(
    "at",
    ["purpose", "making", None],
    ids=["the-purpose-stage", "a-stage-that-waits-on-no-word", "the-flow-ended"],
)
def test_a_work_that_awaits_no_pass_is_not_signed(at: str | None) -> None:
    """Given a work standing in the purpose stage, which an aim's stages end, in making and testing,
    which ends with its last task, or with its flow ended.
    When it's signed.
    Then Wrong is raised."""
    with pytest.raises(Wrong):
        signed(standing(at))


def test_the_purpose_stage_awaiting_its_agreement_holds_the_work() -> None:
    """Given a work whose flow holds the purpose stage alone, its agreement awaited.
    When the work is moved.
    Then it stands in the purpose stage still."""
    steering = rn_files.flowing([], rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose"), False)
    assert moved(steering) == steering


def test_the_agreed_purpose_stage_moves_the_work_to_its_flows_next_stage() -> None:
    """Given a work standing in the purpose stage, its agreement given, with a task in the
    architecture.
    When the work is moved.
    Then it stands in the architecture."""
    architecture = {**rn_files.ARCHITECTURE, "next": "generator"}
    steering = standing("purpose", "given", tasks=[architecture])
    assert moved(steering) == standing("architecture", tasks=[architecture])


def test_the_inspections_pass_ends_the_flow() -> None:
    """Given a work standing in the inspection, its pass given, with no task left.
    When the work is moved.
    Then its flow has ended, standing in no stage."""
    assert moved(standing("inspection", "given")) == standing(None)


def test_a_stage_with_a_task_left_holds_the_work() -> None:
    """Given a work standing in making and testing with a task left.
    When the work is moved.
    Then it stands in making and testing still."""
    steering = standing("making", tasks=[COMMAND])
    assert moved(steering) == steering


def test_the_work_moves_past_each_stage_with_nothing_to_make() -> None:
    """Given a work standing in the architecture, with no task in any stage.
    When the work is moved.
    Then it stands in the inspection, its pass awaited, with no word of the user's in between."""
    assert moved(standing("architecture")) == standing("inspection")


@pytest.mark.parametrize(
    "waiting",
    [{"asked": ["A fact."]}, {"redesign": {"asked": ["A fact."]}}],
    ids=["a-plan-out", "a-design-out"],
)
def test_the_settled_purpose_stage_is_passed_while_a_plan_or_a_design_is_out(
    waiting: dict[str, Any],
) -> None:
    """Given a work whose purpose stage is settled, with a plan or a design out.
    When the work is moved.
    Then it stands in the architecture, and no further, though no task is there yet."""
    held = {**standing("purpose", "given"), **waiting}
    assert moved(held) == {**standing("architecture"), **waiting}
