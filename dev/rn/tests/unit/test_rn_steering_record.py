from __future__ import annotations

import re
from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.record import LIMIT, aimed, moved, taken_in
from steering.rounds import Stand

MADE_IN = Stand(entry_under_way=None, waits_on_role=None, has_result=True)
PAGE = {
    "task": "Print a second page.",
    "kind": "code",
    "stage": "development-and-tests",
    "needs": [],
}


def test_a_first_aim_makes_the_steering_with_its_flow_at_the_hearing() -> None:
    """Given the work with no steering and no closed task, and the aim that the hearing gives as
    it starts: no tree, no task, no decision, and its flow with the stages' starting names.
    When the aim is taken in.
    Then the steering holds no task and no decision, and its flow of the hearing alone, its
    agreement awaited, the work standing in it, with those names, its version for the command to
    mark, and no task is canceled."""
    aim = {"tasks": [], "decisions": [], "flow": rn_files.told_flow(names=rn_files.STARTING_NAMES)}
    made, canceled = taken_in(None, aim, [], {})
    flow = rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_NAMES)
    want = {"tasks": [], "decisions": [], "flow": flow}
    assert (made, canceled) == (want, [])


def command(steering: dict[str, Any]) -> dict[str, Any]:
    return steering["tasks"][0]


def holding(**fields: Any) -> dict[str, Any]:
    held = rn_files.steering()
    command(held).update(fields)
    return held


def told(next_: str) -> dict[str, Any]:
    held = rn_files.aim(rn_files.tasks())
    command(held)["next"] = next_
    return held


def test_a_new_task_takes_the_id_past_the_steering_and_the_closed_tasks() -> None:
    """Given a steering holding 001 and 002, and a closed task 005.
    When an aim that keeps both and adds a task is taken in.
    Then the new task takes 006, as an id is never given again."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"].append({**PAGE})
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]
    made, _ = taken_in(rn_files.steering(), aim, closed, {})
    assert [each["id"] for each in made["tasks"]] == ["001", "002", "006"]


def test_a_later_aim_keeps_where_each_task_is_and_the_flow() -> None:
    """Given a steering whose command is at its evaluator, once evaluated, in 02-content, and an
    aim with no flow that puts the guide first and rewords the command's task.
    When the aim is taken in.
    Then the command's task keeps its next role, its evaluated Rounds, and its entry, with the
    aim's words, in the aim's order, and the flow stays as held."""
    held = holding(next="evaluator", evaluated=1, entry="02-content")
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"].reverse()
    aim["tasks"][1]["task"] = "Print one invoice."
    made, canceled = taken_in(held, aim, [], {})
    assert made["tasks"][1] == {**command(held), "task": "Print one invoice."}
    assert (made["tasks"][0]["id"], made["flow"], canceled) == (
        rn_files.GUIDE_ID,
        held["flow"],
        [],
    )


def test_what_a_task_rests_on_is_taken_as_each_aim_gives_it() -> None:
    """Given a steering whose command and guide each rest on something.
    When an aim that gives the command something else to rest on, the guide nothing, and a new
    task something of its own is taken in.
    Then each task rests on what the aim gives it, the guide on nothing."""
    held = rn_files.steering()
    for each in held["tasks"]:
        each["rests_on"] = ["The total has two decimals."]
    aim = rn_files.aim([*rn_files.tasks(), rn_files.TASKS[0]])
    aim["tasks"][0]["rests_on"] = ["The total has no decimals."]
    aim["tasks"][2]["rests_on"] = ["The second page repeats the total."]
    made, _ = taken_in(held, aim, [], {})
    assert [each.get("rests_on") for each in made["tasks"]] == [
        ["The total has no decimals."],
        None,
        ["The second page repeats the total."],
    ]


def test_a_task_the_aim_leaves_out_is_canceled() -> None:
    """Given a steering whose command works in 01-content.
    When an aim that keeps only the guide is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held, canceled."""
    held = holding(entry="01-content")
    made, canceled = taken_in(held, rn_files.aim(rn_files.tasks((rn_files.GUIDE_ID,))), [], {})
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert canceled == [{**command(held), "closed": "canceled"}]


def test_a_task_the_aim_says_is_completed_closes_as_completed() -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content, its one
    evaluated Round.
    When an aim that keeps both tasks and says the command is completed is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held,
    completed, with no role to start."""
    held = holding(next="orchestrator", evaluated=1, entry="02-content")
    made, closed = taken_in(held, told("completed"), [], {rn_files.COMMAND_ID: MADE_IN})
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert closed == [{**command(held), "closed": "completed"}]


def test_a_task_completed_closes_before_a_task_left_out() -> None:
    """Given a steering holding the command, one of whose Rounds holds a role's result, and the
    guide.
    When an aim that says the command is completed and leaves the guide out is taken in.
    Then the steering holds no task, and the command comes back completed, then the guide
    canceled, in the order the aim took them."""
    held = rn_files.steering()
    aim = rn_files.aim([{**rn_files.tasks()[0], "next": "completed"}])
    made, closed = taken_in(held, aim, [], {rn_files.COMMAND_ID: MADE_IN})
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
    aim["tasks"].append({**PAGE, "next": "completed"})
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [], {})
    assert str(refused.value) == (
        "a new task has made nothing to complete; say completed only of a task that's left, by"
        " its id"
    )


def test_a_task_of_the_refactoring_that_names_no_refactor_is_refused() -> None:
    """Given the work with no steering and no closed task.
    When the aim agreed at the hearing, its refactoring's task naming no refactor, is taken in.
    Then Wrong is raised, naming the task and the refactor best practice to give it for its
    form."""
    aim = rn_files.agreed()
    del aim["tasks"][1]["refactor"]
    with pytest.raises(Wrong) as refused:
        taken_in(None, aim, [], {})
    assert str(refused.value) == (
        "task 002 of the refactoring names no refactor; give it the refactor best practice of its"
        " form: refactor-code for code, refactor-doc for a document"
    )


def test_a_new_task_that_mends_what_a_closed_task_made_starts_at_its_fixer() -> None:
    """Given a steering holding the guide, and the command closed as completed.
    When an aim that keeps the guide and adds a task with no id whose next is fixer is taken in.
    Then the new task takes 003 and fixer as its next, with no entry, as its fixer starts its own,
    and no task is canceled."""
    aim = rn_files.aim(rn_files.tasks((rn_files.GUIDE_ID,)))
    mend = {
        "task": "Rename the command to bill.",
        "kind": "code",
        "stage": "development-and-tests",
        "needs": [],
        "next": "fixer",
    }
    aim["tasks"].append(mend)
    closed = [{**rn_files.tasks((rn_files.COMMAND_ID,))[0], "closed": "completed"}]
    made, canceled = taken_in(rn_files.steering((rn_files.GUIDE_ID,)), aim, closed, {})
    mend = {"id": "003", **mend}
    assert (made["tasks"], canceled) == ([*rn_files.tasks((rn_files.GUIDE_ID,)), mend], [])


@pytest.mark.parametrize("key", ["004", "005"], ids=["between-them", "a-closed-tasks"])
def test_an_id_that_names_no_task_left_and_isnt_past_every_id_is_refused(key: str) -> None:
    """Given a steering holding 001 and 002, and a closed task 005.
    When an aim with a task of id 004, or of the closed task's 005, is taken in.
    Then Wrong is raised, naming the id, and telling to give a new task an id past every id or
    none, one whose next is fixer to mend what a closed task made, and one with no next to make
    it again from its first Round."""
    aim = rn_files.aim([{**rn_files.TASKS[0], "id": key}])
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, closed, {})
    assert str(refused.value) == (
        f"no task left has the id {key}; give a task that's left by its id, and a new one with no"
        " id or one past 005: to mend what a closed task made, a new one whose next is fixer,"
        " and to make it again from its first Round, a new one with no next"
    )


def needing(*needs: dict[str, str], **fields: Any) -> dict[str, Any]:
    return {**PAGE, "needs": list(needs), **fields}


FORMAT = {"what": "the total's format", "task": "007"}
PRINTER = {"what": "the user's answer on the printer"}


def test_a_new_task_takes_the_id_its_aim_gives_for_others_to_need() -> None:
    """Given a steering holding 001 and 002, and an aim that keeps both and adds a task of its own
    id 007, one that needs what 007 gives and an answer of the user's, and one with no id.
    When the aim is taken in.
    Then the steering holds 007 by that id, the two others past it, and each task's needs as
    given."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"] += [needing(FORMAT, PRINTER), needing(id="007"), needing()]
    made, _ = taken_in(rn_files.steering(), aim, [], {})
    assert [(each["id"], each["needs"]) for each in made["tasks"]] == [
        ("001", []),
        ("002", []),
        ("008", [FORMAT, PRINTER]),
        ("007", []),
        ("009", []),
    ]


def test_an_id_given_to_two_tasks_is_refused() -> None:
    """Given a steering holding 001 and 002.
    When an aim that adds two tasks, each of id 007, is taken in.
    Then Wrong is raised, naming the id, as a need that names it would name both."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"] += [needing(id="007"), needing(id="007")]
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [], {})
    assert str(refused.value) == "the aim gives the id 007 to two tasks; give each its own"


def test_a_new_task_of_its_own_id_that_is_completed_is_refused() -> None:
    """Given a steering holding the command and the guide.
    When an aim that adds a task of id 007 whose next is completed is taken in.
    Then Wrong is raised, as a new task has made nothing to complete."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"].append(needing(id="007", next="completed"))
    with pytest.raises(Wrong, match="a new task has made nothing to complete"):
        taken_in(rn_files.steering(), aim, [], {})


@pytest.mark.parametrize(
    ("given_by", "closed"),
    [("002", []), ("003", [{"closed": "canceled", "id": "003"}]), ("009", [])],
    ids=["canceled-by-this-aim", "canceled-before", "never-was"],
)
def test_a_need_of_a_task_that_gives_nothing_is_refused(
    given_by: str, closed: list[dict[str, str]]
) -> None:
    """Given a task that needs what one gives that this aim leaves out, that was canceled before,
    or that never was.
    When the aim is taken in.
    Then Wrong is raised, naming both tasks and the need."""
    aim = rn_files.aim(rn_files.tasks((rn_files.COMMAND_ID,)))
    aim["tasks"][0]["needs"] = [{"what": "the words of the guide", "task": given_by}]
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [{**PAGE, **each} for each in closed], {})
    assert str(refused.value) == (
        f"task 001 needs 'the words of the guide' from task {given_by}, which is canceled or never"
        " was; name the task that gives it now, or leave the task out of the need"
    )


@pytest.mark.parametrize(
    ("closed", "next_"),
    [([{"closed": "completed", "id": "002"}], None), ([], "completed")],
    ids=["completed-before", "completed-by-this-aim"],
)
def test_a_need_of_a_completed_task_is_taken(
    closed: list[dict[str, str]], next_: str | None
) -> None:
    """Given a command that needs what the guide gives, the guide completed before this aim, or
    by it.
    When the aim is taken in.
    Then the command holds the need."""
    aim = rn_files.aim(rn_files.tasks((rn_files.COMMAND_ID,)))
    need = {"what": "the words of the guide", "task": "002"}
    aim["tasks"][0]["needs"] = [need]
    held = rn_files.steering((rn_files.COMMAND_ID,))
    if next_:
        aim["tasks"].append({**rn_files.tasks()[1], "next": next_})
        held = rn_files.steering()
    made, _ = taken_in(
        held, aim, [{**PAGE, **each} for each in closed], {rn_files.GUIDE_ID: MADE_IN}
    )
    assert command(made)["needs"] == [need]


def test_needs_that_go_round_in_a_circle_are_refused() -> None:
    """Given an aim whose task 003 needs what 004 gives, 004 what 005 gives, and 005 what 003
    gives.
    When the aim is taken in.
    Then Wrong is raised, naming the circle, as none of them could ever start."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"] += [
        needing({"what": "a", "task": "004"}, id="003"),
        needing({"what": "b", "task": "005"}, id="004"),
        needing({"what": "c", "task": "003"}, id="005"),
    ]
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [], {})
    assert re.fullmatch(
        r"the needs go round in a circle: task (003 needs 004 needs 005 needs 003"
        r"|004 needs 005 needs 003 needs 004|005 needs 003 needs 004 needs 005);"
        r" name in each only what another gives before it",
        str(refused.value),
    )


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
    made, _ = taken_in(held, told(next_), [], {})
    assert command(made) == {**rn_files.tasks()[0], **kept}


def test_a_round_past_the_limit_is_refused() -> None:
    """Given a steering whose command has its LIMIT Rounds evaluated.
    When an aim that has it made again on what was weighed is taken in.
    Then Wrong is raised, saying that a fixer mends what's left or a new task makes it again."""
    held = holding(next="orchestrator", evaluated=LIMIT, entry="02-content")
    with pytest.raises(Wrong, match="say fixer to mend what they left, or leave it out"):
        taken_in(held, told("generator"), [], {})


def test_a_weighing_that_says_nothing_of_its_task_leaves_it_waiting() -> None:
    """Given a steering whose command waits on the orchestrator's weighing.
    When an aim that says nothing of what the command takes next is taken in.
    Then the command still waits on the weighing, as `steering due` keeps showing it."""
    held = holding(next="orchestrator", entry="01-content")
    made, _ = taken_in(held, rn_files.aim(rn_files.tasks()), [], {})
    assert command(made)["next"] == "orchestrator"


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
    ],
    ids=["made", "point", "made-on-the-answer", "more", "more-again", "fix-point"],
)
def test_each_result_moves_its_task_on(
    fields: dict[str, Any], role: str, result: dict[str, Any], evaluated: int, kept: dict[str, Any]
) -> None:
    """Given a steering in development and tests whose command works in 01-content.
    When the steering is moved on by the result of a role that ends there, at its first end, on
    the answer to its point, or after it already ended.
    Then the command takes what follows that role's result, a Round evaluated again counted once,
    and no task is completed."""
    held = holding(entry="01-content", **fields)
    made, completed = moved(held, rn_files.COMMAND_ID, role, result, evaluated)
    assert (command(made), completed) == ({**command(held), **kept}, [])


def test_a_good_trial_of_a_task_that_names_a_refactoring_takes_it_to_its_refactorer() -> None:
    """Given a steering in development and tests whose command, which names refactor-code, waits
    on its evaluator in 02-content, once evaluated.
    When the steering is moved on by the evaluator's result with nothing more, its second.
    Then the command has its refactorer next, its Rounds counted at 2, and no entry, as its
    refactorer starts its own, and no task is completed."""
    held = holding(entry="02-content", next="evaluator", evaluated=1)
    made, completed = moved(held, rn_files.COMMAND_ID, "evaluator", GOOD, 2)
    want = {**rn_files.tasks()[0], "next": "refactorer", "evaluated": 2}
    assert (command(made), completed) == (want, [])


@pytest.mark.parametrize(
    ("role", "result"),
    [("refactorer", MADE), ("fixer", FIXED)],
    ids=["refactored", "fixed"],
)
def test_a_task_that_ends_is_completed(role: str, result: dict[str, Any]) -> None:
    """Given a steering in development and tests whose command, which names refactor-code, works
    in 01-content, refactored or mended.
    When the steering is moved on.
    Then the command's task goes, the guide's is left, and the command comes back completed, as a
    mend goes back to the user with no refactoring after it."""
    held = holding(entry="01-content", next=role)
    made, completed = moved(held, rn_files.COMMAND_ID, role, result, 0)
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert completed == [{**command(held), "closed": "completed"}]


def hearing() -> dict[str, Any]:
    return rn_files.flowing([], rn_files.held_flow(rn_files.HEARING, "hearing"), with_ost=False)


def test_the_aim_agreed_at_the_hearing_starts_each_task_at_its_stages_first_role() -> None:
    """Given a steering whose flow holds the hearing alone, and the aim that the user agreed
    to: its tree, its decision, the requirements' task, the refactoring's task, and the basic flow
    as they chose it.
    When the aim is taken in.
    Then the steering holds the tree, each task with its id from 001 and its stage's first role,
    the generator, then the refactorer, the decision, and the flow that the user chose, still at
    the hearing, as steering moves it on after."""
    aim = rn_files.agreed()
    made, canceled = taken_in(hearing(), aim, [], {})
    tasks = [
        {**rn_files.ARCHITECTURE, "next": "generator"},
        {**rn_files.REFACTORING, "next": "refactorer"},
    ]
    flow = rn_files.held_flow(rn_files.HELD, "hearing")
    want = rn_files.flowing(tasks, flow)
    del want["rn"]
    assert (made, canceled) == (want, [])


def test_a_target_deep_in_the_tree_is_found() -> None:
    """Given a tree whose target lies under a smaller opportunity.
    When the target is asked.
    Then it's that solution."""
    tree = rn_files.ost()["opportunities"]
    picked = tree.pop(0)
    tree[0]["children"] = [picked]
    assert aimed(tree) == rn_files.target_of({"ost": rn_files.ost()})


def test_a_tree_with_no_target_has_none() -> None:
    """Given a tree whose one solution isn't the target.
    When the target is asked.
    Then there's none."""
    assert aimed(rn_files.ost(target=False)["opportunities"]) is None


CHANGED = {
    **rn_files.PURPOSE,
    "why": "The accountants wait each month's end, and print in a language that isn't theirs.",
}


def test_the_aim_the_user_agreed_to_gives_the_purpose() -> None:
    """Given a steering at its hearing with no purpose, and the aim that the user agreed to, with
    the purpose and intent, its tasks, and the flow they chose.
    When the aim is taken in.
    Then the steering holds the purpose and intent as given, beside the tree, the tasks, the
    decisions, and the chosen flow."""
    held = rn_files.flowing([], rn_files.held_flow(rn_files.HEARING, "hearing"), with_ost=False)
    aim = {**rn_files.agreed(), "purpose": rn_files.PURPOSE}
    made, canceled = taken_in(held, aim, [], {})
    want = {
        "ost": rn_files.ost(),
        "purpose": rn_files.PURPOSE,
        "tasks": [
            {"id": "001", **rn_files.ARCHITECTURE, "next": "generator"},
            {"id": "002", **rn_files.REFACTORING, "next": "refactorer"},
        ],
        "decisions": [rn_files.DECISION],
        "flow": rn_files.held_flow(
            [{"stage": "hearing", "word": "given"}, *rn_files.HELD[1:]], "hearing"
        ),
    }
    assert (made, canceled) == (want, [])


def test_an_aim_with_no_purpose_keeps_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and a later aim with none, as at each
    role's result.
    When the aim is taken in.
    Then the steering holds the purpose and intent as held, as only the user's word changes
    them."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made, _ = taken_in(held, rn_files.aim(rn_files.tasks()), [], {})
    want = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    del want["rn"]
    assert made == want


def test_an_aim_with_the_purpose_changed_replaces_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and an aim with the intent changed, as the
    user agreed once their words changed what the work is for.
    When the aim is taken in.
    Then the steering holds the purpose and intent as the aim gives them."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made, _ = taken_in(held, {**rn_files.aim(rn_files.tasks()), "purpose": CHANGED}, [], {})
    want = {**rn_files.steering(), "purpose": CHANGED}
    del want["rn"]
    assert made == want
