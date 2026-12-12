"""The unit cases of steering/record.py."""

from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.record import LIMIT, marked, moved, taken_in


def test_a_first_aim_makes_the_steering() -> None:
    """Given the work with no steering and no closed task, and an aim with its tree, tasks, and
    decision.
    When the aim is taken in.
    Then the steering holds each, the tasks with ids from 001 in their order, none started, and
    no stage, its version for the command to mark, and no task is canceled."""
    made, canceled = taken_in(None, rn_files.aim(), [])
    assert ({**made, "rn": rn_files.VERSION}, canceled) == (rn_files.steering(), [])


def command(steering: dict[str, Any]) -> dict[str, Any]:
    return steering["tasks"][0]


def holding(stage: str | None = None, **fields: Any) -> dict[str, Any]:
    held = rn_files.steering(stage=stage)
    command(held).update(fields)
    return held


def told(next_: str) -> dict[str, Any]:
    """An aim that keeps each task by its id and says what the command takes next."""
    held = rn_files.aim(rn_files.tasks())
    command(held)["next"] = next_
    return held


def test_a_new_task_takes_the_id_past_the_steering_and_the_closed_tasks() -> None:
    """Given a steering holding 001 and 002, and a closed task 005.
    When an aim that keeps both and adds a task is taken in.
    Then the new task takes 006, as an id is never given again."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"].append({"task": "Print a second page.", "kind": "code"})
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]
    made, _ = taken_in(rn_files.steering(), aim, closed)
    assert [each["id"] for each in made["tasks"]] == ["001", "002", "006"]


def test_a_later_aim_keeps_where_each_task_is_and_the_stage() -> None:
    """Given a steering in the user's hands whose command is at its evaluator, once evaluated, in
    02-content, and an aim that keeps the target's stage, puts the guide first, and rewords the
    command's task.
    When the aim is taken in.
    Then the command's task keeps its next role, its evaluated Rounds, and its entry, with the
    aim's words, in the aim's order, and the target's stage stays."""
    held = holding("trying", next="evaluator", evaluated=1, entry="02-content")
    aim = rn_files.aim(rn_files.tasks())
    rn_files.target_of(aim)["stage"] = "trying"
    aim["tasks"].reverse()
    aim["tasks"][1]["task"] = "Print one invoice."
    made, canceled = taken_in(held, aim, [])
    assert made["tasks"][1] == {**command(held), "task": "Print one invoice."}
    stage = rn_files.target_of(made)["stage"]
    assert (made["tasks"][0]["id"], stage, canceled) == (rn_files.GUIDE_ID, "trying", [])


def test_a_task_the_aim_leaves_out_is_canceled() -> None:
    """Given a steering whose command works in 01-content.
    When an aim that keeps only the guide is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held, canceled."""
    held = holding(entry="01-content")
    made, canceled = taken_in(held, rn_files.aim(rn_files.tasks((rn_files.GUIDE_ID,))), [])
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert canceled == [{**command(held), "closed": "canceled"}]


def test_a_task_the_aim_says_is_completed_closes_as_completed() -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content, its one
    evaluated Round.
    When an aim that keeps both tasks and says the command is completed is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held,
    completed, with no role to start."""
    held = holding(next="orchestrator", evaluated=1, entry="02-content")
    made, closed = taken_in(held, told("completed"), [])
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert closed == [{**command(held), "closed": "completed"}]


def test_a_task_completed_closes_before_a_task_left_out() -> None:
    """Given a steering holding the command and the guide.
    When an aim that says the command is completed and leaves the guide out is taken in.
    Then the steering holds no task, and the command comes back completed, then the guide
    canceled, in the order the aim took them."""
    held = rn_files.steering()
    aim = rn_files.aim([{**rn_files.tasks()[0], "next": "completed"}])
    made, closed = taken_in(held, aim, [])
    assert made["tasks"] == []
    assert closed == [
        {**rn_files.tasks()[0], "closed": "completed"},
        {**rn_files.tasks()[1], "closed": "canceled"},
    ]


def test_a_new_task_that_is_completed_is_refused() -> None:
    """Given a steering holding the command and the guide.
    When an aim that keeps both and adds a task with no id whose next is completed is taken in.
    Then Wrong is raised, as a new task has made nothing to complete."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"].append({"task": "Print.", "kind": "code", "next": "completed"})
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [])
    assert str(refused.value) == (
        "a new task has made nothing to complete; say completed only of a task that's left, by"
        " its id"
    )


def test_a_new_task_that_mends_what_a_closed_task_made_starts_at_its_fixer() -> None:
    """Given a steering holding the guide, and the command closed as completed.
    When an aim that keeps the guide and adds a task with no id whose next is fixer is taken in.
    Then the new task takes 003 and fixer as its next, with no entry, as its fixer starts its own,
    and no task is canceled."""
    aim = rn_files.aim(rn_files.tasks((rn_files.GUIDE_ID,)))
    aim["tasks"].append({"task": "Rename the command to bill.", "kind": "code", "next": "fixer"})
    closed = [{**rn_files.tasks((rn_files.COMMAND_ID,))[0], "closed": "completed"}]
    made, canceled = taken_in(rn_files.steering((rn_files.GUIDE_ID,)), aim, closed)
    mend = {"id": "003", "task": "Rename the command to bill.", "kind": "code", "next": "fixer"}
    assert (made["tasks"], canceled) == ([*rn_files.tasks((rn_files.GUIDE_ID,)), mend], [])


def test_an_id_that_names_no_task_left_is_refused() -> None:
    """Given a steering holding 001 and 002.
    When an aim with a task of id 009 is taken in.
    Then Wrong is raised, naming the id, and telling a new task whose next is fixer to mend what
    a closed task made, and a new task with no next to make it again from its first Round."""
    aim = rn_files.aim([{**rn_files.TASKS[0], "id": "009"}])
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [])
    assert str(refused.value) == (
        "no task left has the id 009; give a task that's left by its id, and a new one with no"
        " id: to mend what a closed task made, a new one whose next is fixer, and to make it"
        " again from its first Round, a new one with no next"
    )


def test_an_aim_with_a_new_target_takes_it_to_its_own_hand_over() -> None:
    """Given a steering whose target the user said is enough, and an aim that aims at the rules
    with a solution of their own.
    When the aim is taken in.
    Then the new target holds no stage, as it's handed over anew."""
    aim = rn_files.aim(target=False)
    rn_files.target_of(aim)["stage"] = "enough"
    aim["ost"]["opportunities"][1]["solutions"] = [
        {"solution": "The command checks each rule.", "target": True, "assumptions": ["x"]}
    ]
    made, _ = taken_in(rn_files.steering(ids=(), stage="enough"), aim, [])
    assert "stage" not in made["ost"]["opportunities"][1]["solutions"][0]


@pytest.mark.parametrize(
    ("held", "given"),
    [(None, "trying"), ("trying", "enough"), ("trying", None)],
    ids=["added", "changed", "removed"],
)
def test_an_aim_that_changes_a_stage_is_refused(held: str | None, given: str | None) -> None:
    """Given a steering whose target is at the stage held, absent where None.
    When an aim that gives the target the stage given is taken in.
    Then Wrong is raised, naming the solution, as only a mark writes a stage."""
    aim = rn_files.aim()
    if given:
        rn_files.target_of(aim)["stage"] = given
    with pytest.raises(Wrong, match="changes the stage of the solution"):
        taken_in(rn_files.steering(stage=held), aim, [])


def test_a_first_aim_with_a_stage_is_refused() -> None:
    """Given no steering yet.
    When an aim whose target holds a stage is taken in.
    Then Wrong is raised, as a target is handed over before it holds one."""
    aim = rn_files.aim()
    rn_files.target_of(aim)["stage"] = "trying"
    with pytest.raises(Wrong, match="changes the stage of the solution"):
        taken_in(None, aim, [])


@pytest.mark.parametrize(
    ("next_", "fields", "kept"),
    [
        ("generator", {"evaluated": 1}, {"next": "generator", "evaluated": 1}),
        ("fixer", {"evaluated": 2}, {"next": "fixer", "evaluated": 2}),
    ],
    ids=["generator", "fixer"],
)
def test_what_the_aim_says_comes_next_is_taken_in(
    next_: str, fields: dict[str, Any], kept: dict[str, Any]
) -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content.
    When an aim that says what the command takes next is taken in.
    Then the command holds it, with no entry, as its next role starts its own."""
    held = holding(next="orchestrator", entry="02-content", **fields)
    made, _ = taken_in(held, told(next_), [])
    assert command(made) == {**rn_files.tasks()[0], **kept}


REFACTORING = {"task": "Refactor the code of the pull request.", "kind": "code"}


def refactoring(stage: str | None) -> dict[str, Any]:
    """An aim with the target at the stage given, which adds a task that refactors the code."""
    aim = rn_files.aim([])
    if stage:
        rn_files.target_of(aim)["stage"] = stage
    aim["tasks"].append({**REFACTORING, "refactor": "refactor-code"})
    return aim


def refactorings(**fields: Any) -> dict[str, Any]:
    """A steering whose target the user said is enough, its one task left refactoring the code as
    001, with the fields given."""
    held = rn_files.steering(ids=(), stage="enough")
    held["tasks"] = [{"id": "001", **REFACTORING, "refactor": "refactor-code", **fields}]
    return held


def test_a_refactoring_once_the_target_is_enough_starts_at_its_refactorer() -> None:
    """Given a steering with no task left, whose target the user said is enough.
    When an aim that adds a task refactoring the code by refactor-code is taken in.
    Then the steering holds the task with its refactor best practice and the refactorer next, as
    a refactoring has no Round of content, and the target stays enough."""
    made, _ = taken_in(rn_files.steering(ids=(), stage="enough"), refactoring("enough"), [])
    assert {**made, "rn": rn_files.VERSION} == refactorings(next="refactorer")


@pytest.mark.parametrize("stage", [None, "trying", "refactored", "inspected"])
def test_a_refactoring_while_the_target_is_not_enough_is_refused(stage: str | None) -> None:
    """Given a steering with no task left, its target before the hand-over, in the user's hands,
    refactored, or inspected.
    When an aim that adds a task refactoring the code is taken in.
    Then Wrong is raised, naming the task and that a refactoring waits for the user to say the
    target is enough, as a later task or mend would throw it away."""
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(ids=(), stage=stage), refactoring(stage), [])
    assert str(refused.value) == (
        "the task 'Refactor the code of the pull request.' refactors by refactor-code, which is"
        " taken in only while the target is enough, once the user says so and before it's"
        " refactored; give the task with no refactor, or give it then"
    )


@pytest.mark.parametrize(
    ("kind", "refactor", "fit"),
    [("code", "refactor-doc", "refactor-code"), ("readme", "refactor-code", "refactor-doc")],
    ids=["code", "document"],
)
def test_a_refactor_that_doesnt_fit_the_kind_is_refused(kind: str, refactor: str, fit: str) -> None:
    """Given a steering whose target the user said is enough.
    When an aim that adds a task refactoring code by refactor-doc, or a readme by refactor-code,
    is taken in.
    Then Wrong is raised, naming the task and the refactor its kind takes."""
    aim = refactoring("enough")
    aim["tasks"][0].update(kind=kind, refactor=refactor)
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(ids=(), stage="enough"), aim, [])
    assert str(refused.value) == (
        f"the task 'Refactor the code of the pull request.' is of the kind {kind}, which"
        f" {fit} refactors, not {refactor}; give refactor-code for code, and refactor-doc for"
        " each other kind"
    )


def test_a_refactoring_given_again_without_its_refactor_is_refused() -> None:
    """Given a steering whose target is enough, its refactoring task 001 left.
    When an aim that gives 001 again with no refactor is taken in.
    Then Wrong is raised, naming the task and its refactor, as a task's start would find none."""
    aim = rn_files.aim([{"id": "001", **REFACTORING}])
    rn_files.target_of(aim)["stage"] = "enough"
    with pytest.raises(Wrong) as refused:
        taken_in(refactorings(next="refactorer"), aim, [])
    assert str(refused.value) == (
        "task 001 refactors by refactor-code; give it again with that refactor, or leave it out"
        " to cancel it"
    )


def test_a_refactorer_said_again_after_its_point_is_taken_in() -> None:
    """Given a steering whose target is enough, its refactoring task waiting on the
    orchestrator's weighing of its refactorer's point in 01-refactor.
    When an aim that says the task takes its refactorer next is taken in.
    Then the task holds the refactorer next, with no entry, as its refactorer starts a new Round."""
    aim = refactoring("enough")
    aim["tasks"][0].update(id="001", next="refactorer")
    made, _ = taken_in(refactorings(next="orchestrator", entry="01-refactor"), aim, [])
    assert made["tasks"] == refactorings(next="refactorer")["tasks"]


def test_a_refactorer_said_of_a_task_with_no_refactor_is_refused() -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content.
    When an aim that says the command takes a refactorer next is taken in.
    Then Wrong is raised, as a task's Rounds and Fixes end with no refactoring."""
    held = holding(next="orchestrator", evaluated=1, entry="02-content")
    with pytest.raises(Wrong) as refused:
        taken_in(held, told("refactorer"), [])
    assert str(refused.value) == (
        "task 001 has no refactor, and a task's Rounds and Fixes end with no refactoring; say"
        " generator, fixer, or completed of it, and refactor its kind across the pull request by"
        " a refactoring task once the target is enough"
    )


@pytest.mark.parametrize("next_", ["generator", "fixer"])
def test_a_round_of_content_or_a_fix_said_of_a_refactoring_is_refused(next_: str) -> None:
    """Given a steering whose target the user said is enough, and an aim that adds a refactoring
    task.
    When the aim says the task takes a generator, or a fixer, next.
    Then Wrong is raised, naming the task, as a refactoring is taken by its refactorer alone."""
    aim = refactoring("enough")
    aim["tasks"][0]["next"] = next_
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(ids=(), stage="enough"), aim, [])
    assert str(refused.value) == (
        "task 001 refactors by refactor-code, which its refactorer alone takes; say refactorer or"
        " completed of it"
    )


def test_a_round_past_the_limit_is_refused() -> None:
    """Given a steering whose command has its LIMIT Rounds evaluated.
    When an aim that has it made again on what was weighed is taken in.
    Then Wrong is raised, saying that a fixer mends what's left or a new task makes it again."""
    held = holding(next="orchestrator", evaluated=LIMIT, entry="02-content")
    with pytest.raises(Wrong, match="say fixer to mend what they left, or leave it out"):
        taken_in(held, told("generator"), [])


def test_a_weighing_that_says_nothing_of_its_task_leaves_it_waiting() -> None:
    """Given a steering whose command waits on the orchestrator's weighing.
    When an aim that says nothing of what the command takes next is taken in.
    Then the command still waits on the weighing, as `steering due` keeps showing it."""
    held = holding(next="orchestrator", entry="01-content")
    made, _ = taken_in(held, rn_files.aim(rn_files.tasks()), [])
    assert command(made)["next"] == "orchestrator"


def results(**by_role: Any) -> dict[str, dict[str, Any]]:
    return {rn_files.COMMAND_ID: by_role}


MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Which printer?"}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {"result": "evaluated", "good": [], "more": [{"condition": "N1", "good_when": "x"}]}
FIXED = {"result": "made", "files": []}


@pytest.mark.parametrize(
    ("fields", "by_role", "kept"),
    [
        ({}, {"generator": MADE}, {"next": "evaluator"}),
        ({"next": "generator"}, {"generator": POINT}, {"next": "orchestrator"}),
        (
            {"next": "evaluator"},
            {"generator": MADE, "evaluator": MORE},
            {"next": "orchestrator", "evaluated": 1},
        ),
        (
            {"next": "refactorer", "refactor": "refactor-code"},
            {"refactorer": POINT},
            {"next": "orchestrator"},
        ),
        ({"next": "fixer"}, {"fixer": POINT}, {"next": "orchestrator"}),
        ({"next": "evaluator"}, {"generator": MADE}, {}),
    ],
    ids=["made", "point", "more", "refactor-point", "fix-point", "no-result"],
)
def test_each_result_moves_its_task_on(
    fields: dict[str, Any], by_role: dict[str, Any], kept: dict[str, Any]
) -> None:
    """Given a steering whose command works in 01-content, and the results its entry holds.
    When the steering is moved on by them.
    Then the command takes what follows its next role's result, and stays where that role has
    none yet, and no task is completed."""
    held = holding(entry="01-content", **fields)
    want = {**command(held), **kept}
    want = {key: value for key, value in want.items() if value is not None}
    made, completed = moved(held, results(**by_role))
    assert (command(made), completed) == (want, [])


@pytest.mark.parametrize(
    ("fields", "by_role"),
    [
        ({"next": "refactorer", "refactor": "refactor-code"}, {"refactorer": MADE}),
        ({"next": "evaluator", "evaluated": 1}, {"generator": MADE, "evaluator": GOOD}),
        ({"next": "fixer"}, {"fixer": FIXED}),
    ],
    ids=["refactored", "good", "fixed"],
)
def test_a_task_that_ends_is_completed(fields: dict[str, Any], by_role: dict[str, Any]) -> None:
    """Given a steering whose command works in 01-content, refactored, judged good, or mended.
    When the steering is moved on.
    Then the command's task goes, the guide's is left, and the command comes back completed, as a
    task's Rounds and Fixes end with no refactoring."""
    held = holding(entry="01-content", **fields)
    made, completed = moved(held, results(**by_role))
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert [(each["id"], each["closed"]) for each in completed] == [("001", "completed")]


def test_each_stage_is_marked() -> None:
    """Given a steering with no task left.
    When the work is marked trying, then enough.
    Then the target is at each stage in turn."""
    trying = marked(rn_files.steering(ids=()), "trying")
    enough = marked(trying, "enough")
    assert (rn_files.target_of(trying)["stage"], rn_files.target_of(enough)["stage"]) == (
        "trying",
        "enough",
    )


def test_a_mark_with_no_target_is_refused() -> None:
    """Given a steering whose tree holds no target.
    When the work is marked trying.
    Then Wrong is raised, saying to give the target."""
    with pytest.raises(Wrong, match="no target to mark"):
        marked(rn_files.steering(ids=(), target=False), "trying")


def test_a_stage_that_is_not_one_is_refused() -> None:
    """Given a steering.
    When the work is marked waiting.
    Then Wrong is raised, naming the stages."""
    with pytest.raises(Wrong, match="trying, enough, refactored, inspected"):
        marked(rn_files.steering(), "waiting")
