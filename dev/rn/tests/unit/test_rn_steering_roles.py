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
    [("architecture", "generator"), ("refactoring", "refactorer"), ("inspection", "fixer")],
    ids=["a-making-stage", "the-refactoring", "the-inspection"],
)
def test_a_new_task_starts_at_its_stages_first_role(stage: str, role: str) -> None:
    """Given a new task in the architecture, the refactoring, or the inspection, with no next
    told.
    When its first role is asked.
    Then it's the generator, as the architecture and the construction make; the
    refactorer alone; or the fixer alone."""
    assert first(stage, None) == role


@pytest.mark.parametrize(
    ("stage", "told"),
    [
        ("architecture", "generator"),
        ("construction", "fixer"),
        ("refactoring", "refactorer"),
        ("inspection", "generator"),
    ],
    ids=["made-again", "a-mend", "a-refactoring", "what-the-last-try-found-missing"],
)
def test_a_role_told_that_its_stage_runs_is_taken(stage: str, told: str) -> None:
    """Given a task in the architecture told to make again, one in the construction told to mend,
    one in the refactoring told to refactor, or one in the inspection told to make.
    When its first role is asked.
    Then it's the role told."""
    assert first(stage, told) == told


@pytest.mark.parametrize(
    ("stage", "told"),
    [
        ("refactoring", "generator"),
        ("inspection", "refactorer"),
        ("construction", "refactorer"),
        ("inception", None),
    ],
    ids=[
        "made-in-the-refactoring",
        "refactored-in-the-inspection",
        "refactored-early",
        "the-inception",
    ],
)
def test_a_role_that_its_stage_doesnt_run_is_refused(stage: str, told: str | None) -> None:
    """Given a task told to make in the refactoring, to refactor in the inspection or in
    the construction, or a task in the inception.
    When its first role is asked.
    Then Wrong is raised, as each stage runs only its own roles, and the
    inception is the orchestrator's alone."""
    with pytest.raises(Wrong):
        first(stage, told)


@pytest.mark.parametrize(
    "stage",
    ["architecture", "construction"],
    ids=["the-architecture", "construction"],
)
def test_a_made_round_goes_to_its_trial(stage: str) -> None:
    """Given a task of the architecture or of the construction, at its generator.
    When the generator ends, its Round made.
    Then the task goes on to its evaluator."""
    assert after(task_in(stage), "generator", MADE) == "evaluator"


def test_a_trial_that_finds_more_goes_to_the_orchestrators_weighing() -> None:
    """Given a task of the architecture at its evaluator.
    When the evaluator ends, finding more to do.
    Then the task goes on to the orchestrator's weighing."""
    assert after(task_in("architecture"), "evaluator", MORE) == "orchestrator"


def test_a_good_trial_closes_a_task_that_names_no_refactoring() -> None:
    """Given a task of the construction that names no refactoring, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task closes, as the refactoring is a stage of its own."""
    assert after(task_in("construction"), "evaluator", GOOD) is None


@pytest.mark.parametrize(
    ("stage", "role"),
    [
        ("refactoring", "refactorer"),
        ("architecture", "fixer"),
        ("construction", "fixer"),
        ("inspection", "fixer"),
    ],
    ids=[
        "the-refactoring",
        "a-mend-of-the-architecture",
        "a-mend-in-the-users-try",
        "a-mend-in-the-inspection",
    ],
)
def test_a_refactoring_or_a_mend_closes_its_task_once_made(stage: str, role: str) -> None:
    """Given a task of the refactoring at its refactorer, or a task at its fixer in the
    design, in the construction while the user tries the work, or in the inspection.
    When the role ends, its work made.
    Then the task closes, as a mend in any stage goes back to the user with no Round of
    evaluation and no refactoring after it."""
    assert after(task_in(stage), role, MADE) is None


def test_a_good_trial_of_a_task_that_names_a_refactoring_goes_to_its_refactorer() -> None:
    """Given a task of the construction that names refactor-code, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task goes on to its refactorer, as an older rn's records hold such tasks part way."""
    task = {**task_in("construction"), "refactor": "refactor-code"}
    assert after(task, "evaluator", GOOD) == "refactorer"


def test_a_mend_of_a_task_that_names_a_refactoring_closes_it() -> None:
    """Given a task of the construction that names refactor-code, at its fixer.
    When the fixer ends, its mend made.
    Then the task closes, as a mend goes back to the user with no refactoring after it."""
    task = {**task_in("construction"), "refactor": "refactor-code"}
    assert after(task, "fixer", MADE) is None


def test_a_point_goes_to_the_orchestrator() -> None:
    """Given a task of the architecture at its generator.
    When the generator ends with a point.
    Then the task goes on to the orchestrator."""
    assert after(task_in("architecture"), "generator", POINT) == "orchestrator"
