from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering.progress import after_result

MADE = {"result": "made", "files": [rn_files.COMMAND]}


POINT = {"result": "point", "point": "Which printer?"}


GOOD = {"result": "evaluated", "good": [], "more": []}


MORE = {"result": "evaluated", "good": [], "more": [{"condition": "N1", "good_when": "x"}]}


FIXED = {"result": "made", "files": []}


@pytest.mark.parametrize(
    ("fields", "role", "result", "evaluated", "kept"),
    [
        ({}, "generator", MADE, 0, {"next": "evaluator"}),
        ({"next": "generator"}, "generator", POINT, 0, {"next": "orchestrator"}),
        ({"next": "orchestrator"}, "generator", MADE, 0, {"next": "evaluator"}),
        ({"next": "evaluator"}, "evaluator", MORE, 1, {"next": "orchestrator", "evaluated": 1}),
        (
            {"next": "orchestrator", "evaluated": 1},
            "evaluator",
            MORE,
            1,
            {"next": "orchestrator", "evaluated": 1},
        ),
        ({"next": "fixer"}, "fixer", POINT, 0, {"next": "orchestrator"}),
        ({"next": "fixer"}, "fixer", FIXED, 0, {"next": "evaluator"}),
        ({"next": "refactorer"}, "refactorer", MADE, 0, {"next": "evaluator"}),
    ],
    ids=[
        "made",
        "point",
        "made-on-the-answer",
        "more",
        "more-again",
        "fix-point",
        "fix-made",
        "refactored",
    ],
)
def test_each_result_moves_its_task_on(
    fields: dict[str, Any], role: str, result: dict[str, Any], evaluated: int, kept: dict[str, Any]
) -> None:
    """Given a steering in the construction whose command works in 01-content.
    When the steering is moved on by the result of a role that ends there, at its first end, on
    the answer to its point, or after it already ended.
    Then the command takes what follows that role's result, a Round evaluated again counted once,
    and no task is completed."""
    held = rn_files.holding(entry="01-content", **fields)
    made, completed = after_result(held, rn_files.COMMAND_ID, role, result, evaluated)
    assert (rn_files.first_task(made), completed) == ({**rn_files.first_task(held), **kept}, [])


def test_a_good_trial_of_a_task_that_names_a_refactoring_takes_it_to_its_refactorer() -> None:
    """Given a steering in the construction whose command, which names refactor-code, waits
    on its evaluator in 02-content, once evaluated.
    When the steering is moved on by the evaluator's result with nothing more, its second.
    Then the command has its refactorer next, its Rounds counted at 2, and no entry, as its
    refactorer starts its own, and no task is completed."""
    held = rn_files.holding(entry="02-content", next="evaluator", evaluated=1)
    made, completed = after_result(held, rn_files.COMMAND_ID, "evaluator", GOOD, 2)
    want = {**rn_files.tasks()[0], "next": "refactorer", "evaluated": 2}
    assert (rn_files.first_task(made), completed) == (want, [])


@pytest.mark.parametrize("entry", ["01-refactor", "01-fix"], ids=["refactoring-tried", "fixed"])
def test_a_task_that_ends_is_completed(entry: str) -> None:
    """Given a steering in the construction whose command, which names refactor-code, waits on
    its evaluator in 01-refactor or 01-fix.
    When the steering is moved on by the evaluator's result with nothing more.
    Then the command's task goes, the guide's is left, and the command comes back completed, as a
    mend goes back to the user with no refactoring after it."""
    held = rn_files.holding(entry=entry, next="evaluator")
    made, completed = after_result(held, rn_files.COMMAND_ID, "evaluator", GOOD, 0)
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert completed == [{**rn_files.first_task(held), "evaluated": 0, "closed": "completed"}]
