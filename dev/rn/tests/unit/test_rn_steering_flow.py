from __future__ import annotations

import copy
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
SKELETON = {**rn_files.SKELETON, "next": "generator"}
# A flow that a new target left during the user's try of whether the work is enough, as it stood.
LEFT = rn_files.standing_at("development-and-tests", "handed")


def standing(
    at: str | None,
    word: str | None = None,
    tasks: list[dict[str, Any]] | None = None,
    stages: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    return rn_files.flowing(tasks or [], [rn_files.standing_at(at, word, stages)])


def test_a_mend_of_an_ended_stage_goes_in_the_stage_where_the_work_stands() -> None:
    """Given a work standing in development and tests, and tasks given to a mend in the
    requirements, which ended, and to the refactoring, after it.
    When the tasks are staged.
    Then the mend belongs to development and tests, as the work never moves back, and the
    refactoring's task stays in the refactoring."""
    steering = standing("development-and-tests", tasks=[MEND, REFACTORING])
    staged(steering)
    assert steering == standing(
        "development-and-tests",
        tasks=[{**MEND, "stage": "development-and-tests"}, REFACTORING],
    )


@pytest.mark.parametrize(
    ("at", "task"),
    [
        ("development-and-tests", {k: v for k, v in COMMAND.items() if k != "stage"}),
        ("requirements", SKELETON),
        (None, MEND),
    ],
    ids=["no-stage", "a-stage-the-flow-skips", "the-flow-ended"],
)
def test_a_task_that_no_stage_of_the_flow_can_hold_is_refused(
    at: str | None, task: dict[str, Any]
) -> None:
    """Given a work in a flow, and a task with no stage; a task in the design, which the flow
    skips, after the requirements where the work stands; or a task given once the flow has ended.
    When the tasks are staged.
    Then Wrong is raised, as each task belongs to one stage of the flow, and a target added after
    the inspection takes a flow of its own."""
    stages = [each for each in rn_files.HELD if each["stage"] != "design"]
    steering = standing(at, tasks=[task], stages=stages)
    with pytest.raises(Wrong):
        staged(steering)


def test_a_task_of_the_flow_a_new_target_left_is_refused() -> None:
    """Given a work whose first flow a new target left in development and tests, what it made in
    the user's hands, and whose second holds the hearing alone, and a task kept in development and
    tests.
    When the tasks are staged.
    Then Wrong is raised, telling to leave each task out of the aim that opens the hearing, as the
    tasks of the flow left go as the aim leaves them out, and no stage of the hearing holds one."""
    steering = rn_files.flowing([COMMAND], [LEFT, rn_files.held_flow(rn_files.HEARING, "hearing")])
    with pytest.raises(Wrong, match="leave each task out of the aim that opens the hearing"):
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
        ("requirements", "awaited", "enough"),
        (None, None, "signed"),
    ],
    ids=[
        "the-hearing",
        "a-try-not-handed",
        "the-inspection-handed",
        "a-stage-that-waits-on-none",
        "a-mark-of-no-flow",
        "the-flow-ended",
    ],
)
def test_a_mark_that_the_stage_doesnt_wait_on_is_refused(
    at: str | None, word: str | None, mark: str
) -> None:
    """Given a work standing in the hearing, whose agreement only an aim gives; in development and
    tests before what it made is in the user's hands; in the inspection, which hands nothing over;
    in the design that the user chose not to see, with its task left; a mark of a work with no
    flow; or a flow that has ended.
    When the work is marked so.
    Then Wrong is raised, as a stage ends only on the word it waits on, given in its place."""
    stages = copy.deepcopy(rn_files.HELD)
    stages[2] = {"stage": "design"}
    steering = standing(at, word, tasks=[SKELETON] if at == "design" else [], stages=stages)
    with pytest.raises(Wrong):
        signed(steering, mark)


def test_a_mark_during_a_new_targets_hearing_is_refused() -> None:
    """Given a work whose first flow a new target left in development and tests, what it made in
    the user's hands, and whose second holds the hearing alone, its agreement awaited.
    When the work is marked signed.
    Then Wrong is raised, as the work stands in the new target's hearing, whose agreement only an
    aim gives, and the flow left stays as it stood."""
    steering = rn_files.flowing([], [LEFT, rn_files.held_flow(rn_files.HEARING, "hearing")])
    with pytest.raises(Wrong):
        signed(steering, "signed")


def test_the_hearing_awaiting_its_agreement_holds_the_work() -> None:
    """Given a work whose one flow holds the hearing alone, its agreement awaited.
    When the work is moved.
    Then it stands in the hearing still."""
    steering = rn_files.flowing([], [rn_files.held_flow(rn_files.HEARING, "hearing")], False)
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
    refactoring, which the user chose not to see, and none in the inspection.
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
    "first",
    [rn_files.standing_at(None), LEFT],
    ids=["after-the-flow-ended", "a-flow-left-during-the-users-try"],
)
def test_a_new_targets_flow_moves_and_the_flow_before_it_stays(first: dict[str, Any]) -> None:
    """Given a work whose first flow has ended, or was left by the new target in development and
    tests with what it made in the user's hands, and whose second, of development and tests alone,
    has its hearing given with a task in development and tests.
    When the work is moved.
    Then the second flow stands in development and tests, and the first stays as it stood."""
    new = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    steering = rn_files.flowing([COMMAND], [first, rn_files.held_flow(new, "hearing")])
    assert moved(steering) == rn_files.flowing(
        [COMMAND], [first, rn_files.held_flow(new, "development-and-tests")]
    )
