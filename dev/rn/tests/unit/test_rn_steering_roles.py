from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.roles import ended, first

MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {
    "result": "evaluated",
    "good": [],
    "more": [{"condition": "N1", "good_when": "The accountant finds the total at a glance."}],
}


def task(stage: str, **fields: Any) -> dict[str, Any]:
    return {"id": rn_files.COMMAND_ID, **rn_files.TASKS[0], "stage": stage, **fields}


@pytest.mark.parametrize(
    ("stage", "role"),
    [("requirements", "generator"), ("refactoring", "refactorer"), ("inspection", "fixer")],
    ids=["a-making-stage", "the-refactoring", "the-inspection"],
)
def test_a_new_task_starts_at_its_stages_first_role(stage: str, role: str) -> None:
    """Given a new task in the requirements, the refactoring, or the inspection, with no next
    told.
    When its first role is asked.
    Then it's the generator, as the requirements, the design, and development and tests make; the
    refactorer alone; or the fixer alone."""
    assert first(stage, None) == role


@pytest.mark.parametrize(
    ("stage", "told"),
    [("design", "generator"), ("development-and-tests", "fixer"), ("refactoring", "refactorer")],
    ids=["made-again", "a-mend", "a-refactoring"],
)
def test_a_role_told_that_its_stage_runs_is_taken(stage: str, told: str) -> None:
    """Given a task in the design told to make again, one in development and tests told to mend,
    or one in the refactoring told to refactor.
    When its first role is asked.
    Then it's the role told."""
    assert first(stage, told) == told


@pytest.mark.parametrize(
    ("stage", "told"),
    [
        ("refactoring", "generator"),
        ("inspection", "generator"),
        ("development-and-tests", "refactorer"),
        ("hearing", None),
    ],
    ids=["made-in-the-refactoring", "made-in-the-inspection", "refactored-early", "the-hearing"],
)
def test_a_role_that_its_stage_doesnt_run_is_refused(stage: str, told: str | None) -> None:
    """Given a task told to make in the refactoring or in the inspection, to refactor in
    development and tests, or a task in the hearing.
    When its first role is asked.
    Then Wrong is raised, as each stage runs only the roles that the user agreed for it, and the
    hearing is the orchestrator's alone."""
    with pytest.raises(Wrong):
        first(stage, told)


def test_a_made_round_closes_a_task_of_the_requirements_with_no_trial() -> None:
    """Given a task of the requirements at its generator in 01-content.
    When the generator ends, its Round made.
    Then the task closes, as the user is the first reader of the requirements."""
    each = task("requirements", next="generator", entry="01-content")
    assert ended("requirements", each, "generator", MADE) is None


@pytest.mark.parametrize(
    "stage", ["design", "development-and-tests"], ids=["the-design", "development-and-tests"]
)
def test_a_made_round_of_the_design_or_development_and_tests_goes_to_its_trial(
    stage: str,
) -> None:
    """Given a task of the design, or of development and tests, at its generator in 01-content.
    When the generator ends, its Round made.
    Then the task goes on to its evaluator in 01-content."""
    each = task(stage, next="generator", entry="01-content")
    assert ended(stage, each, "generator", MADE) == task(
        stage, next="evaluator", entry="01-content"
    )


def test_a_trial_that_finds_more_goes_to_the_orchestrators_weighing() -> None:
    """Given a task of the design at its evaluator in 01-content, once evaluated.
    When the evaluator ends, finding more to do.
    Then the task goes on to the orchestrator's weighing of 01-content."""
    each = task("design", next="evaluator", entry="01-content", evaluated=1)
    assert ended("design", each, "evaluator", MORE) == task(
        "design", next="orchestrator", entry="01-content", evaluated=1
    )


def test_a_good_trial_closes_a_task_of_development_and_tests_with_no_refactoring() -> None:
    """Given a task of development and tests that names refactor-code, at its evaluator in
    01-content, once evaluated.
    When the evaluator ends, finding nothing more.
    Then the task closes, as the refactoring is a stage of its own."""
    each = task("development-and-tests", next="evaluator", entry="01-content", evaluated=1)
    assert ended("development-and-tests", each, "evaluator", GOOD) is None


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
    each = task(stage, next=role, entry="01-refactor" if role == "refactorer" else "01-fix")
    assert ended(stage, each, role, MADE) is None


def test_a_point_goes_to_the_orchestrator() -> None:
    """Given a task of the requirements at its generator in 01-content.
    When the generator ends with a point.
    Then the task goes on to the orchestrator, who puts the point to the user."""
    each = task("requirements", next="generator", entry="01-content")
    assert ended("requirements", each, "generator", POINT) == task(
        "requirements", next="orchestrator", entry="01-content"
    )
