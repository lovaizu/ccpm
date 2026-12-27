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
    the inspection opens the flow anew at its own hearing."""
    stages = [each for each in rn_files.HELD if each["stage"] != "design"]
    steering = standing(at, tasks=[task], stages=stages)
    with pytest.raises(Wrong):
        staged(steering)


def test_the_hand_over_puts_the_stages_deliverables_in_the_users_hands() -> None:
    """Given a work standing in the requirements, its word awaited, with no task left.
    When the work is marked handed.
    Then the requirements' word is handed, and the work still stands in them."""
    assert signed(standing("requirements"), "handed") == standing("requirements", "handed")


@pytest.mark.parametrize(
    ("at", "word"),
    [("development-and-tests", "handed"), ("inspection", "awaited")],
    ids=["the-users-word", "the-inspections-pass"],
)
def test_the_word_a_stage_waits_on_is_given(at: str, word: str) -> None:
    """Given a work standing in development and tests with what it made in the user's hands, or
    in the inspection with its pass awaited.
    When the work is marked signed.
    Then the stage's word is given, and the work still stands in it, as steering moves it on."""
    assert signed(standing(at, word), "signed") == standing(at, "given")


@pytest.mark.parametrize(
    ("at", "word", "mark"),
    [
        ("hearing", "awaited", "signed"),
        ("development-and-tests", "awaited", "signed"),
        ("inspection", "awaited", "handed"),
        ("design", None, "handed"),
        (None, None, "signed"),
    ],
    ids=[
        "the-hearing",
        "a-try-not-handed",
        "the-inspection-handed",
        "a-stage-that-waits-on-none",
        "the-flow-ended",
    ],
)
def test_a_mark_that_the_stage_doesnt_wait_on_is_refused(
    at: str | None, word: str | None, mark: str
) -> None:
    """Given a work standing in the hearing, whose agreement only an aim gives; in development and
    tests before what it made is in the user's hands; in the inspection, which hands nothing over;
    in the design, which waits on no word of the user's, with its task left; or a flow that has
    ended.
    When the work is marked so.
    Then Wrong is raised, as a stage ends only on the word it waits on, given in its place."""
    steering = standing(at, word, tasks=[DESIGN] if at == "design" else [])
    with pytest.raises(Wrong):
        signed(steering, mark)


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


@pytest.mark.parametrize(
    ("word", "tasks"),
    [("given", [COMMAND]), ("handed", []), ("awaited", [])],
    ids=["a-task-left", "in-the-users-hands", "its-hand-over-due"],
)
def test_a_stage_with_a_task_left_or_its_word_not_given_holds_the_work(
    word: str, tasks: list[dict[str, Any]]
) -> None:
    """Given a work standing in development and tests with its word given and a task left, or
    with no task left and its word handed or awaited.
    When the work is moved.
    Then it stands in development and tests still."""
    steering = standing("development-and-tests", word, tasks=tasks)
    assert moved(steering) == steering


def test_the_work_moves_past_each_stage_with_nothing_to_make_and_no_word_to_wait_on() -> None:
    """Given a work standing in development and tests, its word given, no task in it or in the
    refactoring, which waits on no word of the user's, and none in the inspection.
    When the work is moved.
    Then it stands in the inspection, its pass awaited."""
    steering = standing("development-and-tests", "given")
    assert moved(steering) == standing("inspection")


def test_the_inspections_pass_ends_the_flow() -> None:
    """Given a work standing in the inspection, its pass given, with no task left.
    When the work is moved.
    Then its flow has ended, standing in no stage."""
    assert moved(standing("inspection", "given")) == standing(None)


@pytest.mark.parametrize(
    "stage", ["requirements", "design", "development-and-tests", "refactoring", "inspection"]
)
def test_an_open_hearing_holds_a_task_of_any_stage_after_it(stage: str) -> None:
    """Given a work whose flow holds the hearing alone, and a task of a stage after it.
    When the tasks are staged.
    Then the steering stays as it was, the task in its stage."""
    task = {**COMMAND, "stage": stage}
    steering = rn_files.flowing([task], rn_files.held_flow(rn_files.HEARING, "hearing"))
    assert staged(steering) == steering


def test_a_task_of_a_stage_that_the_agreed_flow_skips_is_refused_at_the_hearing() -> None:
    """Given a work at its hearing whose agreed flow skips the design, holding the design's task.
    When the tasks are staged.
    Then Wrong is raised, as the task's stage isn't among the agreed ones."""
    stages = [each for each in rn_files.HELD if each["stage"] != "design"]
    steering = rn_files.flowing([DESIGN], rn_files.held_flow(stages, "hearing"))
    with pytest.raises(Wrong, match="doesn't take"):
        staged(steering)
