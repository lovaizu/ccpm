from __future__ import annotations

import json
import os
from typing import Any

import rn_files
from place import WorkPlace
from steering.closed import added, held
from steering.rounds import folder_of

NAME = "20261126-invoice-from-statement"
MADE = {"result": "made", "files": [rn_files.COMMAND]}


def started(work: WorkPlace, task: str) -> None:
    rn_files.write_json(os.path.join(folder_of(work, task), "01-content", "generator.json"), MADE)


def test_each_task_that_closes_goes_with_its_rounds(tmp_path: Any) -> None:
    """Given the work whose tasks 001, 002, and 004 each hold a Round, and closed.json holding a
    task 003.
    When 001, completed, and 002, canceled, are added to the closed tasks.
    Then closed.json holds 003, 001, and 002 in that order, and tasks/ holds 004 alone, as no
    step reads a closed task's Rounds, and the pull request holds only the work's changes."""
    work = WorkPlace(str(tmp_path), NAME)
    for task in ("001", "002", "004"):
        started(work, task)
    earlier = {**rn_files.TASKS[0], "id": "003", "closed": "completed"}
    rn_files.write_json(work.closed, {"tasks": [earlier]})
    completed = {**rn_files.TASKS[0], "id": "001", "closed": "completed"}
    canceled = {**rn_files.TASKS[1], "id": "002", "closed": "canceled"}
    added(work, [completed, canceled], rn_files.SCHEMAS)
    assert (held(work, rn_files.SCHEMAS), sorted(os.listdir(work.tasks))) == (
        [earlier, completed, canceled],
        ["004"],
    )


def test_a_task_that_closes_before_it_started_has_no_rounds_to_remove(tmp_path: Any) -> None:
    """Given the work whose task 001 holds a Round, and task 002 none.
    When 002, canceled, is added to the closed tasks.
    Then closed.json holds 002, and tasks/ holds 001 alone."""
    work = WorkPlace(str(tmp_path), NAME)
    started(work, "001")
    canceled = {**rn_files.TASKS[1], "id": "002", "closed": "canceled"}
    added(work, [canceled], rn_files.SCHEMAS)
    assert (held(work, rn_files.SCHEMAS), sorted(os.listdir(work.tasks))) == ([canceled], ["001"])


def test_an_opportunity_that_leaves_the_tree_goes_after_those_before_it(tmp_path: Any) -> None:
    """Given closed.json holding a task and an opportunity that was met.
    When another opportunity is added.
    Then closed.json holds the task as it was, and both opportunities, the one added last."""
    work = WorkPlace(str(tmp_path), NAME)
    task = {**rn_files.TASKS[0], "id": "001", "closed": "completed"}
    met = {"opportunity": rn_files.PRINT}
    rn_files.write_json(work.closed, {"tasks": [task], "opportunities": [met]})
    added(work, [], rn_files.SCHEMAS, [{"opportunity": rn_files.RULES}])
    with open(work.closed, encoding="utf-8") as f:
        assert json.load(f) == {
            "tasks": [task],
            "opportunities": [met, {"opportunity": rn_files.RULES}],
        }


def test_a_task_that_closes_leaves_the_closed_opportunities_as_they_were(tmp_path: Any) -> None:
    """Given closed.json holding an opportunity that was met and no task.
    When a task is added.
    Then closed.json holds the opportunity as it was, and the task."""
    work = WorkPlace(str(tmp_path), NAME)
    met = {"opportunity": rn_files.PRINT}
    rn_files.write_json(work.closed, {"tasks": [], "opportunities": [met]})
    task = {**rn_files.TASKS[0], "id": "001", "closed": "completed"}
    added(work, [task], rn_files.SCHEMAS)
    with open(work.closed, encoding="utf-8") as f:
        assert json.load(f) == {"tasks": [task], "opportunities": [met]}
