from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.roles import after, first


def task_in(stage: str) -> dict[str, Any]:
    return {"id": "001", "task": "Print one invoice.", "kind": "code", "stage": stage}


MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {
    "result": "evaluated",
    "good": [],
    "more": [{"condition": "N1", "good_when": "The accountant finds the total at a glance."}],
}


@pytest.mark.parametrize(
    ("stage", "role"),
    [
        ("requirements", "generator"),
        ("refactoring", "refactorer"),
        ("uat", "generator"),
        ("inspection", "fixer"),
    ],
    ids=["a-making-stage", "the-refactoring", "the-uat", "the-inspection"],
)
def test_a_new_task_starts_at_its_stages_first_role(stage: str, role: str) -> None:
    """Given a new task in the requirements, the refactoring, the UAT, or the inspection, with no
    next told.
    When its first role is asked.
    Then it's the generator, as the requirements, the design, development and tests, and the UAT
    make; the refactorer alone; or the fixer alone."""
    assert first(stage, None) == role


@pytest.mark.parametrize(
    ("stage", "told"),
    [
        ("design", "generator"),
        ("development-and-tests", "fixer"),
        ("refactoring", "refactorer"),
        ("uat", "fixer"),
    ],
    ids=["made-again", "a-mend", "a-refactoring", "a-mend-in-the-uat"],
)
def test_a_role_told_that_its_stage_runs_is_taken(stage: str, told: str) -> None:
    """Given a task in the design told to make again, one in development and tests or in the UAT
    told to mend, or one in the refactoring told to refactor.
    When its first role is asked.
    Then it's the role told."""
    assert first(stage, told) == told


@pytest.mark.parametrize(
    ("stage", "told"),
    [
        ("refactoring", "generator"),
        ("inspection", "generator"),
        ("development-and-tests", "refactorer"),
        ("uat", "refactorer"),
        ("hearing", None),
    ],
    ids=[
        "made-in-the-refactoring",
        "made-in-the-inspection",
        "refactored-early",
        "refactored-late",
        "the-hearing",
    ],
)
def test_a_role_that_its_stage_doesnt_run_is_refused(stage: str, told: str | None) -> None:
    """Given a task told to make in the refactoring or in the inspection, to refactor in
    development and tests or in the UAT, or a task in the hearing.
    When its first role is asked.
    Then Wrong is raised, as each stage runs only the roles that the user agreed for it, and the
    hearing is the orchestrator's alone."""
    with pytest.raises(Wrong):
        first(stage, told)


def test_a_made_round_closes_a_task_of_the_requirements_with_no_trial() -> None:
    """Given a task of the requirements at its generator.
    When the generator ends, its Round made.
    Then the task closes, as the user is the first reader of the requirements."""
    assert after(task_in("requirements"), "generator", MADE) is None


@pytest.mark.parametrize(
    "stage",
    ["design", "development-and-tests", "uat"],
    ids=["the-design", "development-and-tests", "the-uat"],
)
def test_a_made_round_of_a_stage_that_makes_goes_to_its_trial(
    stage: str,
) -> None:
    """Given a task of the design, of development and tests, or of the UAT, at its generator.
    When the generator ends, its Round made.
    Then the task goes on to its evaluator."""
    assert after(task_in(stage), "generator", MADE) == "evaluator"


def test_a_trial_that_finds_more_goes_to_the_orchestrators_weighing() -> None:
    """Given a task of the design at its evaluator.
    When the evaluator ends, finding more to do.
    Then the task goes on to the orchestrator's weighing."""
    assert after(task_in("design"), "evaluator", MORE) == "orchestrator"


def test_a_good_trial_closes_a_task_that_names_no_refactoring() -> None:
    """Given a task of development and tests that names no refactoring, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task closes, as the refactoring is a stage of its own."""
    assert after(task_in("development-and-tests"), "evaluator", GOOD) is None


@pytest.mark.parametrize(
    ("stage", "role"),
    [
        ("refactoring", "refactorer"),
        ("requirements", "fixer"),
        ("development-and-tests", "fixer"),
        ("inspection", "fixer"),
    ],
    ids=[
        "the-refactoring",
        "a-mend-of-the-requirements",
        "a-mend-in-the-users-try",
        "a-mend-in-the-inspection",
    ],
)
def test_a_refactoring_or_a_mend_closes_its_task_once_made(stage: str, role: str) -> None:
    """Given a task of the refactoring at its refactorer, or a task at its fixer in the
    requirements, in development and tests while the user tries the work, or in the inspection.
    When the role ends, its work made.
    Then the task closes, as a mend in any stage goes back to the user with no Round of
    evaluation and no refactoring after it."""
    assert after(task_in(stage), role, MADE) is None


def test_a_good_trial_of_a_task_that_names_a_refactoring_goes_to_its_refactorer() -> None:
    """Given a task of development and tests that names refactor-code, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task goes on to its refactorer, as an older rn's records hold such tasks part way."""
    task = {**task_in("development-and-tests"), "refactor": "refactor-code"}
    assert after(task, "evaluator", GOOD) == "refactorer"


def test_a_mend_of_a_task_that_names_a_refactoring_closes_it() -> None:
    """Given a task of development and tests that names refactor-code, at its fixer.
    When the fixer ends, its mend made.
    Then the task closes, as a mend goes back to the user with no refactoring after it."""
    task = {**task_in("development-and-tests"), "refactor": "refactor-code"}
    assert after(task, "fixer", MADE) is None


def test_a_point_goes_to_the_orchestrator() -> None:
    """Given a task of the requirements at its generator.
    When the generator ends with a point.
    Then the task goes on to the orchestrator, who puts the point to the user."""
    assert after(task_in("requirements"), "generator", POINT) == "orchestrator"
