from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.record import LIMIT, aimed, moved, taken_in
from steering.rounds import Stand

MADE_IN = Stand(entry_under_way=None, waits_on_role=None, has_result=True)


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
    aim["tasks"].append(
        {"task": "Print a second page.", "kind": "code", "stage": "development-and-tests"}
    )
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
    aim["tasks"].append(
        {"task": "Print.", "kind": "code", "stage": "development-and-tests", "next": "completed"}
    )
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
        "next": "fixer",
    }
    aim["tasks"].append(mend)
    closed = [{**rn_files.tasks((rn_files.COMMAND_ID,))[0], "closed": "completed"}]
    made, canceled = taken_in(rn_files.steering((rn_files.GUIDE_ID,)), aim, closed, {})
    mend = {"id": "003", **mend}
    assert (made["tasks"], canceled) == ([*rn_files.tasks((rn_files.GUIDE_ID,)), mend], [])


def test_an_id_that_names_no_task_left_is_refused() -> None:
    """Given a steering holding 001 and 002.
    When an aim with a task of id 009 is taken in.
    Then Wrong is raised, naming the id, and telling a new task whose next is fixer to mend what
    a closed task made, and a new task with no next to make it again from its first Round."""
    aim = rn_files.aim([{**rn_files.TASKS[0], "id": "009"}])
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [], {})
    assert str(refused.value) == (
        "no task left has the id 009; give a task that's left by its id, and a new one with no"
        " id: to mend what a closed task made, a new one whose next is fixer, and to make it"
        " again from its first Round, a new one with no next"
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


HELD_WAY = {
    "rests_on": ["The total has two decimals."],
    "next": "orchestrator",
    "evaluated": 1,
    "entry": "02-content",
}


def waiting(*waits_for: list[str] | None) -> dict[str, Any]:
    """An aim whose new tasks, one for each thing given, wait as given."""
    aimed_ = rn_files.aim(
        [
            {**rn_files.TASKS[0], **({} if each is None else {"waits_for": each})}
            for each in waits_for
        ]
    )
    aimed_["flow"] = rn_files.told_flow()
    return aimed_


def held_tasks(*waits_for: list[str] | None) -> dict[str, Any]:
    held = rn_files.steering()
    for each, waits in zip(held["tasks"], waits_for):
        if waits is not None:
            each["waits_for"] = waits
    return held


def waiting_as(tasks: list[dict[str, Any]], *waits_for: list[str] | None) -> list[dict[str, Any]]:
    """The tasks, each as it stands but for what's given that it waits for."""
    return [
        {**each, **({} if waits is None else {"waits_for": waits})}
        for each, waits in zip(tasks, waits_for, strict=True)
    ]


def new_tasks(*ids: str) -> list[dict[str, Any]]:
    """The tasks that `waiting` adds, as the steering takes them in under these ids."""
    return [{"id": key, **rn_files.TASKS[0], "next": "generator"} for key in ids]


def test_a_new_task_waits_for_another_new_task_by_its_place_among_the_new_ones() -> None:
    """Given a steering holding 001 and 002, and an aim that keeps both, the command waiting for
    the second new task, and adds two, the first waiting for the second.
    When the aim is taken in.
    Then the command and the first new task wait for 004, the second new task's id."""
    aim = rn_files.aim([*rn_files.tasks(), *waiting(["+2"], None)["tasks"]])
    aim["tasks"][0]["waits_for"] = ["+2"]
    made, _ = taken_in(rn_files.steering(), aim, [], {})
    tasks = [*rn_files.tasks(), *new_tasks("003", "004")]
    assert made["tasks"] == waiting_as(tasks, ["004"], None, ["004"], None)


@pytest.mark.parametrize("place", ["+0", "+3"], ids=["before-the-first", "past-the-last"])
def test_a_place_that_no_new_task_holds_is_refused(place: str) -> None:
    """Given an aim of two new tasks, the first waiting for the new task at place 0 or 3.
    When the aim is taken in.
    Then Wrong is raised, telling how places are counted."""
    with pytest.raises(Wrong, match="count them from 1"):
        taken_in(rn_files.steering(ids=()), waiting([place], None), [], {})


def test_what_a_task_waits_for_in_words_is_kept_beside_the_tasks_it_waits_for() -> None:
    """Given an aim that keeps both tasks, the guide waiting for the command and the user's word.
    When the aim is taken in.
    Then the guide waits for both."""
    aim = rn_files.aim(rn_files.tasks())
    aim["tasks"][1]["waits_for"] = ["001", "the user's word"]
    made, _ = taken_in(rn_files.steering(), aim, [], {})
    assert made["tasks"] == waiting_as(rn_files.tasks(), None, ["001", "the user's word"])


def test_an_aim_that_gives_a_task_no_waiting_ends_it() -> None:
    """Given a steering whose guide waits for the user's word.
    When an aim that gives the guide nothing to wait for is taken in.
    Then the guide waits for nothing."""
    held = held_tasks(None, ["the user's word"])
    made, _ = taken_in(held, rn_files.aim(rn_files.tasks()), [], {})
    assert made["tasks"] == rn_files.tasks()


@pytest.mark.parametrize(
    ("waits", "kept"),
    [(["005"], None), (["005", "the user's word"], ["the user's word"])],
    ids=["alone", "beside-words"],
)
def test_a_task_completed_before_is_waited_for_no_more(
    waits: list[str], kept: list[str] | None
) -> None:
    """Given closed task 005, completed, and an aim whose new task waits for it, alone or beside
    words.
    When the aim is taken in.
    Then the task waits only for the words, or for nothing."""
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "completed"}]
    made, _ = taken_in(rn_files.steering(ids=()), waiting(waits), closed, {})
    assert made["tasks"] == waiting_as(new_tasks("006"), kept)


def test_a_task_completed_by_the_same_aim_is_waited_for_no_more() -> None:
    """Given a steering whose command holds a role's result, and an aim that says it's completed
    while the guide waits for it.
    When the aim is taken in.
    Then the guide waits for nothing."""
    aim = told("completed")
    aim["tasks"][1]["waits_for"] = [rn_files.COMMAND_ID]
    made, _ = taken_in(rn_files.steering(), aim, [], {rn_files.COMMAND_ID: MADE_IN})
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))


@pytest.mark.parametrize(
    "closed",
    [[], [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]],
    ids=["no-such-task", "canceled-before"],
)
def test_waiting_for_an_id_that_no_task_left_or_completed_has_is_refused(
    closed: list[dict[str, Any]],
) -> None:
    """Given an aim whose new task waits for 005, which no task has, or which closed as canceled.
    When the aim is taken in.
    Then Wrong is raised, telling to take 005 out of what it waits for."""
    with pytest.raises(Wrong, match="waits_for without 005"):
        taken_in(rn_files.steering(ids=()), waiting(["005"]), closed, {})


def test_canceling_a_task_that_another_still_waits_for_is_refused() -> None:
    """Given a steering whose guide waits for the command.
    When an aim that leaves the command out and keeps the guide waiting for it is taken in.
    Then Wrong is raised, as the guide would be freed by nothing."""
    aim = rn_files.aim(rn_files.tasks((rn_files.GUIDE_ID,)))
    aim["tasks"][0]["waits_for"] = [rn_files.COMMAND_ID]
    with pytest.raises(Wrong, match="waits_for without 001"):
        taken_in(held_tasks(None, ["001"]), aim, [], {})


@pytest.mark.parametrize(
    ("waits", "circle"),
    [
        ((["+1"],), "001 waits for 001"),
        ((["+2"], ["+3"], ["+1"]), "001 waits for 002 waits for 003 waits for 001"),
        ((["+2"], ["+3"], ["+2"]), "002 waits for 003 waits for 002"),
    ],
    ids=["itself", "three", "behind-another"],
)
def test_tasks_that_wait_for_each_other_in_a_circle_are_refused(
    waits: tuple[list[str], ...], circle: str
) -> None:
    """Given an aim of new tasks that wait for themselves, three in a ring, or a ring behind a
    task outside it.
    When the aim is taken in.
    Then Wrong is raised, naming the circle."""
    with pytest.raises(Wrong, match=f"circle, {circle};"):
        taken_in(rn_files.steering(ids=()), waiting(*waits), [], {})


def test_tasks_that_wait_for_one_task_along_two_ways_are_taken() -> None:
    """Given an aim whose first new task waits for the second and the third, each of which waits
    for the fourth.
    When the aim is taken in.
    Then each waits as given, as no task waits for itself."""
    aim = waiting(["+2", "+3"], ["+4"], ["+4"], None)
    made, _ = taken_in(rn_files.steering(ids=()), aim, [], {})
    tasks = new_tasks("001", "002", "003", "004")
    assert made["tasks"] == waiting_as(tasks, ["002", "003"], ["004"], ["004"], None)


@pytest.mark.parametrize(
    ("waits", "kept"),
    [(["001"], None), (["001", "the user's word"], ["the user's word"])],
    ids=["alone", "beside-words"],
)
def test_a_task_that_completes_frees_those_that_wait_for_it(
    waits: list[str], kept: list[str] | None
) -> None:
    """Given a steering whose command works in 01-content, and whose guide, which waits for it,
    alone or beside words, rests on something and waits on the weighing of 02-content, once
    evaluated.
    When the steering is moved on by the fixer's result, which completes the command.
    Then the guide waits only for the words, or for nothing, and keeps all else it held."""
    held = held_tasks(None, waits)
    command(held).update(entry="01-content", next="fixer")
    held["tasks"][1].update(HELD_WAY)
    made, _ = moved(held, rn_files.COMMAND_ID, "fixer", FIXED, 0)
    guide = {**rn_files.tasks()[1], **HELD_WAY}
    assert made["tasks"] == waiting_as([guide], kept)


def test_an_aim_keeps_all_else_that_a_waiting_task_held() -> None:
    """Given a steering whose guide waits for the command and the user's word, rests on something,
    and waits on the weighing of 02-content, once evaluated.
    When an aim that gives the guide what it rests on and waits for again is taken in.
    Then the guide stays as it was held."""
    held = held_tasks(None, ["001", "the user's word"])
    held["tasks"][1].update(HELD_WAY)
    aim = rn_files.aim(waiting_as(rn_files.tasks(), None, ["001", "the user's word"]))
    aim["tasks"][1]["rests_on"] = HELD_WAY["rests_on"]
    made, _ = taken_in(held, aim, [], {})
    assert made["tasks"] == held["tasks"]


@pytest.mark.parametrize(
    "item",
    ["001 ", "task 001", "#001", "Tasks 001 and 002", "id: 001", "+1 ", "  "],
    ids=["spaced", "task", "hash", "two", "id", "spaced-place", "blanks"],
)
def test_waiting_for_an_item_that_says_nothing_in_words_is_refused(item: str) -> None:
    """Given an aim whose guide waits for an id or a place written other than bare, or for blanks
    alone.
    When the aim is taken in.
    Then Wrong is raised, telling to write an id as digits, as the guide would else stay held
    with nothing to free it."""
    aim = rn_files.aim(waiting_as(rn_files.tasks(), None, [item]))
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(), aim, [], {})
    assert str(refused.value) == (
        f"task 002 waits for {item!r}, which says nothing in words; write a task's id as digits"
        " alone, such as 002, or +<place> alone for a new task of this aim, and say anything else"
        " that's awaited in words"
    )


@pytest.mark.parametrize("says", [{}, {"next": "evaluator"}], ids=["no-next", "round-under-way"])
def test_moving_a_task_that_is_held_to_the_hearing_is_refused(says: dict[str, str]) -> None:
    """Given a steering at an open hearing whose command waits on its evaluator, and an aim that
    moves it to the hearing, saying nothing of its next role, or naming the one it waits on.
    When the aim is taken in.
    Then Wrong is raised, as the hearing takes no task."""
    held = rn_files.flowing(
        [{**rn_files.TASKS[0], "next": "evaluator", "entry": "01-content"}],
        rn_files.held_flow(rn_files.HEARING, "hearing"),
        with_ost=False,
    )
    aim = rn_files.aim([{**rn_files.tasks()[0], "stage": "hearing", **says}])
    stands = {"001": Stand(entry_under_way=None, waits_on_role="evaluator", has_result=True)}
    with pytest.raises(Wrong, match="the hearing takes no task"):
        taken_in(held, aim, [], stands)
