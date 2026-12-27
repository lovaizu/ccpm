from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.flow import moved, signed, staged

MEND = {
    "task": "Print the total with two decimals.",
    "kind": "code",
    "stage": "requirements",
    "next": "fixer",
}
COMMAND = {**rn_files.TASKS[0], "stage": "development-and-tests", "next": "generator"}
REFACTORING = {**rn_files.REFACTORING, "next": "refactorer"}
DESIGN = {**rn_files.DESIGN, "next": "generator"}


def standing(
    at: str | None,
    word: str | None = None,
    tasks: list[dict[str, Any]] | None = None,
    stages: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return rn_files.flowing(tasks or [], rn_files.standing_at(at, word, stages))


def test_a_mend_of_an_ended_stage_goes_in_the_stage_where_the_work_stands() -> None:
    """Given a work standing in development and tests, and tasks given to a mend in the
    requirements, which ended, and to the refactoring, after it.
    When the tasks are staged.
    Then the mend belongs to development and tests, as the work never moves back, and the
    refactoring's task stays in the refactoring."""
    steering = standing("development-and-tests", tasks=[MEND, REFACTORING])
    assert staged(steering) == standing(
        "development-and-tests",
        tasks=[{**MEND, "stage": "development-and-tests"}, REFACTORING],
    )


@pytest.mark.parametrize(
    ("at", "task"),
    [("requirements", DESIGN), (None, MEND)],
    ids=["a-stage-the-flow-skips", "the-flow-ended"],
)
def test_a_task_that_no_stage_of_the_flow_can_hold_is_refused(
    at: str | None, task: dict[str, Any]
) -> None:
    """Given a task in the design, which the flow skips, after the requirements where the work
    stands; or a task given once the flow has ended.
    When the tasks are staged.
    Then Wrong is raised, as each task belongs to one stage of the flow, and a target added after
    the inspection opens the flow anew."""
    stages = [each for each in rn_files.HELD if each["stage"] != "design"]
    steering = standing(at, tasks=[task], stages=stages)
    with pytest.raises(Wrong):
        staged(steering)


def test_the_hearing_takes_tasks_of_the_stages_after_it() -> None:
    """Given a work whose flow holds the hearing alone, its stages not yet agreed, and tasks in
    the design and in development and tests.
    When the tasks are staged.
    Then each keeps its stage."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing")
    steering = rn_files.flowing([DESIGN, COMMAND], flow)
    assert staged(steering) == steering


def test_a_task_of_the_hearing_itself_is_refused() -> None:
    """Given a work at its hearing, and a task given the hearing as its stage.
    When the tasks are staged.
    Then Wrong is raised, as the hearing is the orchestrator's alone."""
    task = {**COMMAND, "stage": "hearing"}
    steering = rn_files.flowing([task], rn_files.held_flow(rn_files.HEARING, "hearing"))
    with pytest.raises(Wrong, match="the hearing is the orchestrator's alone"):
        staged(steering)


def test_an_inspection_that_awaits_its_pass_is_signed() -> None:
    """Given a work standing in the inspection, its pass awaited.
    When it's signed.
    Then the pass is given, and the work still stands there, as steering moves it on."""
    assert signed(standing("inspection")) == standing("inspection", "given")


@pytest.mark.parametrize(
    "at",
    ["hearing", "development-and-tests", None],
    ids=["the-hearing", "a-stage-that-waits-on-no-word", "the-flow-ended"],
)
def test_a_work_that_awaits_no_pass_is_not_signed(at: str | None) -> None:
    """Given a work standing in the hearing, which an aim's stages end, in development and tests,
    which ends with its last task, or with its flow ended.
    When it's signed.
    Then Wrong is raised."""
    with pytest.raises(Wrong):
        signed(standing(at))


def test_the_hearing_awaiting_its_agreement_holds_the_work() -> None:
    """Given a work whose flow holds the hearing alone, its agreement awaited.
    When the work is moved.
    Then it stands in the hearing still."""
    steering = rn_files.flowing([], rn_files.held_flow(rn_files.HEARING, "hearing"), False)
    assert moved(steering) == steering


def test_the_agreed_hearing_moves_the_work_to_its_flows_next_stage() -> None:
    """Given a work standing in the hearing, its agreement given, with a task in the requirements.
    When the work is moved.
    Then it stands in the requirements."""
    architecture = {**rn_files.ARCHITECTURE, "next": "generator"}
    steering = standing("hearing", "given", tasks=[architecture])
    assert moved(steering) == standing("requirements", tasks=[architecture])


def test_the_inspections_pass_ends_the_flow() -> None:
    """Given a work standing in the inspection, its pass given, with no task left.
    When the work is moved.
    Then its flow has ended, standing in no stage."""
    assert moved(standing("inspection", "given")) == standing(None)


def test_a_stage_with_a_task_left_holds_the_work() -> None:
    """Given a work standing in development and tests with a task left.
    When the work is moved.
    Then it stands in development and tests still."""
    steering = standing("development-and-tests", tasks=[COMMAND])
    assert moved(steering) == steering


def test_the_work_moves_past_each_stage_with_nothing_to_make() -> None:
    """Given a work standing in the requirements, with no task in any stage.
    When the work is moved.
    Then it stands in the inspection, its pass awaited, with no word of the user's in between."""
    assert moved(standing("requirements")) == standing("inspection")
