from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.roles import after, first


def task_in(phase: str) -> dict[str, Any]:
    return {"id": "001", "task": "Print one invoice.", "kind": "code", "phase": phase}


MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {
    "result": "evaluated",
    "good": [],
    "more": [{"condition": "N1", "good_when": "The accountant finds the total at a glance."}],
}


@pytest.mark.parametrize(
    ("phase", "role"),
    [("architecture", "generator"), ("refactoring", "refactorer"), ("inspection", "fixer")],
    ids=["a-making-phase", "the-refactoring", "the-inspection"],
)
def test_a_new_task_starts_at_its_phases_first_role(phase: str, role: str) -> None:
    """Given a new task in the architecture, the refactoring, or the inspection, with no next
    told.
    When its first role is asked.
    Then it's the generator, as the architecture and the construction make; the
    refactorer alone; or the fixer alone."""
    assert first(phase, None) == role


@pytest.mark.parametrize(
    ("phase", "told"),
    [
        ("architecture", "generator"),
        ("construction", "fixer"),
        ("refactoring", "refactorer"),
        ("inspection", "generator"),
        ("construction", "evaluator"),
    ],
    ids=[
        "made-again",
        "a-mend",
        "a-refactoring",
        "what-the-last-try-found-missing",
        "a-storys-role-play",
    ],
)
def test_a_role_told_that_its_phase_runs_is_taken(phase: str, told: str) -> None:
    """Given a task in the architecture told to make again, one in the construction told to mend,
    one in the refactoring told to refactor, one in the inspection told to make, or one in the
    construction, which makes nothing, told to start at its evaluator.
    When its first role is asked.
    Then it's the role told, and the inspection makes what its last try finds missing, as the
    work never moves back."""
    assert first(phase, told) == told


@pytest.mark.parametrize(
    ("phase", "told"),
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
def test_a_role_that_its_phase_doesnt_run_is_refused(phase: str, told: str | None) -> None:
    """Given a task told to make in the refactoring, to refactor in the inspection or in
    the construction, or a task in the inception.
    When its first role is asked.
    Then Wrong is raised, as each phase runs only its own roles, and the
    inception is the orchestrator's alone."""
    with pytest.raises(Wrong):
        first(phase, told)


@pytest.mark.parametrize(
    "phase",
    ["architecture", "construction"],
    ids=["the-architecture", "construction"],
)
def test_a_made_round_goes_to_its_trial(phase: str) -> None:
    """Given a task of the architecture or of the construction, at its generator.
    When the generator ends, its Round made.
    Then the task goes on to its evaluator."""
    assert after(task_in(phase), "generator", MADE) == "evaluator"


def test_a_trial_that_finds_more_goes_to_the_orchestrators_weighing() -> None:
    """Given a task of the architecture at its evaluator.
    When the evaluator ends, finding more to do.
    Then the task goes on to the orchestrator's weighing."""
    assert after(task_in("architecture"), "evaluator", MORE) == "orchestrator"


def test_a_good_trial_closes_a_task_that_names_no_refactoring() -> None:
    """Given a task of the construction that names no refactoring, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task closes, as the refactoring is a phase of its own."""
    assert after(task_in("construction"), "evaluator", GOOD) is None


def test_a_refactoring_made_goes_to_its_trial() -> None:
    """Given a task of the refactoring at its refactorer.
    When the refactorer ends, its Round made.
    Then the task goes on to its evaluator."""
    assert after(task_in("refactoring"), "refactorer", MADE) == "evaluator"


def test_a_trial_of_a_refactoring_that_finds_more_goes_to_the_orchestrators_weighing() -> None:
    """Given a task of the refactoring whose evaluator tried 01-refactor.
    When the evaluator ends, finding more to do.
    Then the task goes on to the orchestrator's weighing."""
    task = {**task_in("refactoring"), "refactor": "refactor-code", "entry": "01-refactor"}
    assert after(task, "evaluator", MORE) == "orchestrator"


@pytest.mark.parametrize("phase", ["refactoring", "construction"], ids=["in-a-flow", "older-rn"])
def test_a_good_trial_of_a_refactoring_closes_its_task(phase: str) -> None:
    """Given a task that names refactor-code, of the refactoring or of an older rn's construction,
    whose evaluator tried 01-refactor.
    When the evaluator ends, finding nothing more.
    Then the task closes, as another refactoring would come to no end."""
    task = {**task_in(phase), "refactor": "refactor-code", "entry": "02-refactor"}
    assert after(task, "evaluator", GOOD) is None


@pytest.mark.parametrize("phase", ["architecture", "construction", "inspection"])
def test_a_made_mend_goes_to_its_test(phase: str) -> None:
    """Given a task at its fixer in the architecture, the construction, or the inspection.
    When the fixer ends, its mend made.
    Then the task goes on to its evaluator, which tests the problem again."""
    assert after(task_in(phase), "fixer", MADE) == "evaluator"


def test_a_good_trial_of_a_task_that_names_a_refactoring_goes_to_its_refactorer() -> None:
    """Given a task of the construction that names refactor-code, at its evaluator.
    When the evaluator ends, finding nothing more.
    Then the task goes on to its refactorer, as an older rn's records hold such tasks part way."""
    task = {**task_in("construction"), "refactor": "refactor-code", "entry": "01-content"}
    assert after(task, "evaluator", GOOD) == "refactorer"


def test_a_good_test_of_a_mend_closes_a_task_that_names_a_refactoring() -> None:
    """Given a task of the construction that names refactor-code, whose evaluator tested 02-fix.
    When the evaluator ends, finding nothing more.
    Then the task closes, as a mend goes back to the user with no refactoring after it."""
    task = {**task_in("construction"), "refactor": "refactor-code", "entry": "02-fix"}
    assert after(task, "evaluator", GOOD) is None


def played(*hypotheses: str) -> dict[str, Any]:
    found = [{"hypothesis": each, "if_served": "x", "pinpoint": "x"} for each in hypotheses]
    return {"result": "played", "experience": ["I printed it."], "hypotheses": found}


def test_a_play_with_a_hypothesis_goes_to_its_test() -> None:
    """Given a task at its evaluator, and a play with a hypothesis.
    When the play ends.
    Then the task stays with the evaluator, for the start that tests."""
    assert after(task_in("construction"), "play", played("The total is cut off.")) == "evaluator"


@pytest.mark.parametrize(
    ("fields", "goes_to"),
    [({}, None), ({"refactor": "refactor-code", "entry": "01-content"}, "refactorer")],
    ids=["no-refactoring", "a-refactoring-to-take"],
)
def test_a_play_with_no_hypothesis_goes_on_as_a_trial_found_good(
    fields: dict[str, Any], goes_to: str | None
) -> None:
    """Given a task at its evaluator that names a refactoring or none, and a play with no
    hypothesis.
    When the play ends.
    Then the task goes on as one whose trial found nothing to mend."""
    assert after({**task_in("construction"), **fields}, "play", played()) == goes_to


def test_a_point_goes_to_the_orchestrator() -> None:
    """Given a task of the architecture at its generator.
    When the generator ends with a point.
    Then the task goes on to the orchestrator."""
    assert after(task_in("architecture"), "generator", POINT) == "orchestrator"
