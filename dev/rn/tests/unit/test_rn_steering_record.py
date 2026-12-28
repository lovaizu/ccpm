from __future__ import annotations

import re
from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.record import (
    EVALUATED_ROUNDS_LIMIT,
    aimed,
    asked,
    moved,
    planned,
    taken_in,
    with_fact,
)
from steering.rounds import Stand

PLANNED_WITH_NONE_COMPLETED = {
    "end": rn_files.PLAN_END,
    "planned": {"completed": 0, "decisions": len(rn_files.steering()["decisions"])},
}
MADE_IN = Stand(waits_on_role=None, has_result=True)
PAGE = {
    "name": "2ページ目",
    "for": "長い明細も印刷できるようにするため",
    "task": "Print a second page.",
    "kind": "code",
    "phase": "construction",
    "needs": [],
}


def test_a_first_aim_makes_the_steering_with_its_flow_at_the_inception() -> None:
    """Given the work with no steering and no closed task, and the aim that the inception gives as
    it starts: no tree, no task, no decision, and its flow with the language alone.
    When the aim is taken in.
    Then the steering holds no task and no decision, and its flow of the inception alone, its
    agreement awaited, the work standing in it, with that language, its version for the command to
    mark, and the steering holds no task."""
    aim = {"decisions": [], "flow": rn_files.told_flow(language="en")}
    made = taken_in(None, aim)
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")
    want = {"tasks": [], "decisions": [], "flow": flow}
    assert made == want


def command(steering: dict[str, Any]) -> dict[str, Any]:
    return steering["tasks"][0]


def holding(**fields: Any) -> dict[str, Any]:
    held = rn_files.steering()
    command(held).update(fields)
    return held


def told(next_: str) -> dict[str, Any]:
    held = rn_files.plan(rn_files.tasks())
    command(held)["next"] = next_
    return held


def test_a_new_task_takes_the_id_past_the_steering_and_the_closed_tasks() -> None:
    """Given a steering holding 001 and 002, and a closed task 005.
    When an plan that keeps both and adds a task is taken in.
    Then the new task takes 006, as an id is never given again."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"].append({**PAGE})
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]
    made, _ = planned(rn_files.steering(), plan, closed, {})
    assert [each["id"] for each in made["tasks"]] == ["001", "002", "006"]


def test_a_later_plan_keeps_where_each_task_is_and_the_flow() -> None:
    """Given a steering whose command is at its evaluator, once evaluated, in 02-content, and an
    plan with no flow that puts the guide first and rewords the command's task.
    When the plan is taken in.
    Then the command's task keeps its next role, its evaluated Rounds, and its entry, with the
    plan's words, in the plan's order, and the flow stays as held."""
    held = holding(next="evaluator", evaluated=1, entry="02-content")
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"].reverse()
    plan["tasks"][1]["task"] = "Print one invoice."
    made, canceled = planned(held, plan, [], {})
    assert made["tasks"][1] == {**command(held), "task": "Print one invoice."}
    assert (made["tasks"][0]["id"], made["flow"], canceled) == (
        rn_files.GUIDE_ID,
        held["flow"],
        [],
    )


def test_what_a_task_rests_on_is_taken_as_each_plan_gives_it() -> None:
    """Given a steering whose command and guide each rest on something.
    When an plan that gives the command something else to rest on, the guide nothing, and a new
    task something of its own is taken in.
    Then each task rests on what the plan gives it, the guide on nothing."""
    held = rn_files.steering()
    for each in held["tasks"]:
        each["rests_on"] = ["The total has two decimals."]
    plan = rn_files.plan([*rn_files.tasks(), rn_files.TASKS[0]])
    plan["tasks"][0]["rests_on"] = ["The total has no decimals."]
    plan["tasks"][2]["rests_on"] = ["The second page repeats the total."]
    made, _ = planned(held, plan, [], {})
    assert [each.get("rests_on") for each in made["tasks"]] == [
        ["The total has no decimals."],
        None,
        ["The second page repeats the total."],
    ]


def test_a_task_the_plan_leaves_out_is_canceled() -> None:
    """Given a steering whose command works in 01-content.
    When an plan that keeps only the guide is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held, canceled."""
    held = holding(entry="01-content")
    made, canceled = planned(held, rn_files.plan(rn_files.tasks((rn_files.GUIDE_ID,))), [], {})
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert canceled == [{**command(held), "closed": "canceled"}]


def test_a_task_the_plan_says_is_completed_closes_as_completed() -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content, its one
    evaluated Round.
    When an plan that keeps both tasks and says the command is completed is taken in.
    Then the steering holds the guide alone, and the command comes back as it was held,
    completed, with no role to start."""
    held = holding(next="orchestrator", evaluated=1, entry="02-content")
    made, closed = planned(held, told("completed"), [], {rn_files.COMMAND_ID: MADE_IN})
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    assert closed == [{**command(held), "closed": "completed"}]


def test_a_task_completed_closes_before_a_task_left_out() -> None:
    """Given a steering holding the command, one of whose Rounds holds a role's result, and the
    guide.
    When an plan that says the command is completed and leaves the guide out is taken in.
    Then the steering holds no task, and the command comes back completed, then the guide
    canceled, in the order the plan took them."""
    held = rn_files.steering()
    plan = rn_files.plan([{**rn_files.tasks()[0], "next": "completed"}])
    made, closed = planned(held, plan, [], {rn_files.COMMAND_ID: MADE_IN})
    assert made["tasks"] == []
    assert closed == [
        {**rn_files.tasks()[0], "closed": "completed"},
        {**rn_files.tasks()[1], "closed": "canceled"},
    ]


def test_a_new_task_that_is_completed_is_refused() -> None:
    """Given a steering holding the command and the guide.
    When an plan that keeps both and adds a task with no id whose next is completed is taken in.
    Then Wrong is raised, as a new task has made nothing to complete."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"].append({**PAGE, "next": "completed"})
    with pytest.raises(Wrong) as refused:
        planned(rn_files.steering(), plan, [], {})
    assert str(refused.value) == (
        "a new task has made nothing to complete; say completed only of a task that's left, by"
        " its id"
    )


def test_a_task_of_the_refactoring_that_names_no_refactor_is_refused() -> None:
    """Given a steering at its inception, with no closed task.
    When a plan whose refactoring's task names no refactor is taken in.
    Then Wrong is raised, naming the task and the refactor best practice to give it for its
    form."""
    plan = rn_files.plan([rn_files.ARCHITECTURE, rn_files.REFACTORING])
    del plan["tasks"][1]["refactor"]
    with pytest.raises(Wrong) as refused:
        planned(at_the_purpose(), plan, [], {})
    assert str(refused.value) == (
        "task 002 of the refactoring names no refactor; give it the refactor best practice of its"
        " form: refactor-code for code, refactor-doc for a document"
    )


def test_a_new_task_that_mends_what_a_closed_task_made_starts_at_its_fixer() -> None:
    """Given a steering holding the guide, and the command closed as completed.
    When an plan that keeps the guide and adds a task with no id whose next is fixer is taken in.
    Then the new task takes 003 and fixer as its next, with no entry, as its fixer starts its own,
    and no task is canceled."""
    plan = rn_files.plan(rn_files.tasks((rn_files.GUIDE_ID,)))
    mend = {
        "task": "Rename the command to bill.",
        "kind": "code",
        "phase": "construction",
        "needs": [],
        "next": "fixer",
    }
    plan["tasks"].append(mend)
    closed = [{**rn_files.tasks((rn_files.COMMAND_ID,))[0], "closed": "completed"}]
    made, canceled = planned(rn_files.steering((rn_files.GUIDE_ID,)), plan, closed, {})
    mend = {"id": "003", **mend}
    assert (made["tasks"], canceled) == ([*rn_files.tasks((rn_files.GUIDE_ID,)), mend], [])


@pytest.mark.parametrize("key", ["004", "005"], ids=["between-them", "a-closed-tasks"])
def test_an_id_that_names_no_task_left_and_isnt_past_every_id_is_refused(key: str) -> None:
    """Given a steering holding 001 and 002, and a closed task 005.
    When an plan with a task of id 004, or of the closed task's 005, is taken in.
    Then Wrong is raised, naming the id, and telling to give a new task an id past every id or
    none, one whose next is fixer to mend what a closed task made, and one with no next to make
    it again from its first Round."""
    plan = rn_files.plan([{**rn_files.TASKS[0], "id": key}])
    closed = [{**rn_files.tasks()[0], "id": "005", "closed": "canceled"}]
    with pytest.raises(Wrong) as refused:
        planned(rn_files.steering(), plan, closed, {})
    assert str(refused.value) == (
        f"no task left has the id {key}; give a task that's left by its id, none that has"
        " closed, and a new one with no id or one past 005: to mend what a closed task made, a new"
        " one whose next is fixer, and to make it again from its first Round, a new one with no"
        " next"
    )


def needing(*needs: dict[str, str], **fields: Any) -> dict[str, Any]:
    return {**PAGE, "needs": list(needs), **fields}


FORMAT = {"what": "the total's format", "task": "007"}
PRINTER = {"what": "the user's answer on the printer"}


def test_a_new_task_takes_the_id_its_plan_gives_for_others_to_need() -> None:
    """Given a steering holding 001 and 002, and an plan that keeps both and adds a task of its own
    id 007, one that needs what 007 gives and an answer of the user's, and one with no id.
    When the plan is taken in.
    Then the steering holds 007 by that id, the two others past it, and each task's needs as
    given."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"] += [needing(FORMAT, PRINTER), needing(id="007"), needing()]
    made, _ = planned(rn_files.steering(), plan, [], {})
    assert [(each["id"], each["needs"]) for each in made["tasks"]] == [
        ("001", []),
        ("002", []),
        ("008", [FORMAT, PRINTER]),
        ("007", []),
        ("009", []),
    ]


def test_an_id_given_to_two_tasks_is_refused() -> None:
    """Given a steering holding 001 and 002.
    When an plan that adds two tasks, each of id 007, is taken in.
    Then Wrong is raised, naming the id, as a need that names it would name both."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"] += [needing(id="007"), needing(id="007")]
    with pytest.raises(Wrong) as refused:
        planned(rn_files.steering(), plan, [], {})
    assert str(refused.value) == "the plan gives the id 007 to two tasks; give each its own"


def test_a_new_task_of_its_own_id_that_is_completed_is_refused() -> None:
    """Given a steering holding the command and the guide.
    When an plan that adds a task of id 007 whose next is completed is taken in.
    Then Wrong is raised, as a new task has made nothing to complete."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"].append(needing(id="007", next="completed"))
    with pytest.raises(Wrong, match="a new task has made nothing to complete"):
        planned(rn_files.steering(), plan, [], {})


@pytest.mark.parametrize(
    ("given_by", "closed"),
    [("002", []), ("003", [{"closed": "canceled", "id": "003"}]), ("009", [])],
    ids=["canceled-by-this-plan", "canceled-before", "never-was"],
)
def test_a_need_of_a_task_that_gives_nothing_is_refused(
    given_by: str, closed: list[dict[str, str]]
) -> None:
    """Given a task that needs what one gives that this plan leaves out, that was canceled before,
    or that never was.
    When the plan is taken in.
    Then Wrong is raised, naming both tasks and the need, so that no task waits on what can never
    come."""
    plan = rn_files.plan(rn_files.tasks((rn_files.COMMAND_ID,)))
    plan["tasks"][0]["needs"] = [{"what": "the words of the guide", "task": given_by}]
    with pytest.raises(Wrong) as refused:
        planned(rn_files.steering(), plan, [{**PAGE, **each} for each in closed], {})
    assert str(refused.value) == (
        f"task 001 needs 'the words of the guide' from task {given_by}, which is canceled or never"
        " was; name the task that gives it now, or leave the task out of the need"
    )


@pytest.mark.parametrize(
    ("closed", "next_"),
    [([{"closed": "completed", "id": "002"}], None), ([], "completed")],
    ids=["completed-before", "completed-by-this-plan"],
)
def test_a_need_of_a_completed_task_is_taken(
    closed: list[dict[str, str]], next_: str | None
) -> None:
    """Given a command that needs what the guide gives, the guide completed before this plan, or
    by it.
    When the plan is taken in.
    Then the command holds the need."""
    plan = rn_files.plan(rn_files.tasks((rn_files.COMMAND_ID,)))
    need = {"what": "the words of the guide", "task": "002"}
    plan["tasks"][0]["needs"] = [need]
    held = rn_files.steering((rn_files.COMMAND_ID,))
    if next_:
        plan["tasks"].append({**rn_files.tasks()[1], "next": next_})
        held = rn_files.steering()
    made, _ = planned(
        held, plan, [{**PAGE, **each} for each in closed], {rn_files.GUIDE_ID: MADE_IN}
    )
    assert command(made)["needs"] == [need]


def test_needs_that_go_round_in_a_circle_are_refused() -> None:
    """Given an plan whose task 003 needs what 004 gives, 004 what 005 gives, and 005 what 003
    gives.
    When the plan is taken in.
    Then Wrong is raised, naming the circle, as none of them could ever start."""
    plan = rn_files.plan(rn_files.tasks())
    plan["tasks"] += [
        needing({"what": "a", "task": "004"}, id="003"),
        needing({"what": "b", "task": "005"}, id="004"),
        needing({"what": "c", "task": "003"}, id="005"),
    ]
    with pytest.raises(Wrong) as refused:
        planned(rn_files.steering(), plan, [], {})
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
def test_what_the_plan_says_comes_next_is_planned(
    next_: str, fields: dict[str, Any], kept: dict[str, Any]
) -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 02-content.
    When an plan that says what the command takes next is taken in.
    Then the command holds it, with no entry, as its next role starts its own."""
    held = holding(next="orchestrator", entry="02-content", **fields)
    made, _ = planned(held, told(next_), [], {})
    assert command(made) == {**rn_files.tasks()[0], **kept}


def test_a_round_past_the_limit_is_refused() -> None:
    """Given a steering whose command has its EVALUATED_ROUNDS_LIMIT Rounds evaluated.
    When an plan that has it made again on what was weighed is taken in.
    Then Wrong is raised, saying that a fixer mends what's left or a new task makes it again, so
    that remaking that brings no remedy comes to an end."""
    held = holding(next="orchestrator", evaluated=EVALUATED_ROUNDS_LIMIT, entry="02-content")
    with pytest.raises(Wrong, match="say fixer to mend what they left, or leave it out"):
        planned(held, told("generator"), [], {})


def test_a_refactoring_past_the_limit_is_refused() -> None:
    """Given a steering whose refactoring task has its EVALUATED_ROUNDS_LIMIT Rounds evaluated.
    When a plan that has it refactored again is taken in.
    Then Wrong is raised, saying that a fixer mends what's left or a new task makes it again."""
    task = {**rn_files.REFACTORING, "id": "001", "next": "orchestrator", "entry": "02-refactor"}
    held = {**rn_files.steering(), "tasks": [{**task, "evaluated": EVALUATED_ROUNDS_LIMIT}]}
    held["flow"] = rn_files.standing_at("refactoring")
    plan = rn_files.plan([{**task, "next": "refactorer"}])
    with pytest.raises(Wrong, match="say fixer to mend what they left, or leave it out"):
        planned(held, plan, [], {})


def test_a_weighing_that_says_nothing_of_its_task_leaves_it_waiting() -> None:
    """Given a steering whose command waits on the orchestrator's weighing.
    When an plan that says nothing of what the command takes next is taken in.
    Then the command still waits on the weighing, as `steering due` keeps showing it."""
    held = holding(next="orchestrator", entry="01-content")
    made, _ = planned(held, rn_files.plan(rn_files.tasks()), [], {})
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
        ({"next": "refactorer"}, "refactorer", MADE, 0, {"next": "evaluator"}),
    ],
    ids=["made", "point", "made-on-the-answer", "more", "more-again", "fix-point", "refactored"],
)
def test_each_result_moves_its_task_on(
    fields: dict[str, Any], role: str, result: dict[str, Any], evaluated: int, kept: dict[str, Any]
) -> None:
    """Given a steering in the construction whose command works in 01-content.
    When the steering is moved on by the result of a role that ends there, at its first end, on
    the answer to its point, or after it already ended.
    Then the command takes what follows that role's result, a Round evaluated again counted once,
    and no task is completed."""
    held = holding(entry="01-content", **fields)
    made, completed = moved(held, rn_files.COMMAND_ID, role, result, evaluated)
    assert (command(made), completed) == ({**command(held), **kept}, [])


def test_a_good_trial_of_a_task_that_names_a_refactoring_takes_it_to_its_refactorer() -> None:
    """Given a steering in the construction whose command, which names refactor-code, waits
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
    [("evaluator", GOOD), ("fixer", FIXED)],
    ids=["refactoring-tried", "fixed"],
)
def test_a_task_that_ends_is_completed(role: str, result: dict[str, Any]) -> None:
    """Given a steering in the construction whose command, which names refactor-code, works
    in 01-refactor, its refactoring tried or its mend made.
    When the steering is moved on.
    Then the command's task goes, the guide's is left, and the command comes back completed, as a
    mend goes back to the user with no refactoring after it."""
    held = holding(entry="01-refactor", next=role)
    made, completed = moved(held, rn_files.COMMAND_ID, role, result, 0)
    assert made["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    counted = {"evaluated": 0} if role == "evaluator" else {}
    assert completed == [{**command(held), **counted, "closed": "completed"}]


def at_the_purpose() -> dict[str, Any]:
    return rn_files.flowing(
        [], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"), with_ost=False
    )


def test_a_plan_at_the_inception_starts_each_task_at_its_phases_first_role() -> None:
    """Given a steering whose flow holds the inception alone, and a plan of the architecture's
    task and the refactoring's.
    When the plan is taken in.
    Then the steering holds each task with its id from 001 and its phase's first role, the
    generator, then the refactorer, what the plan says ends the work, and the flow as it stood."""
    plan = rn_files.plan([rn_files.ARCHITECTURE, rn_files.REFACTORING])
    made, canceled = planned(at_the_purpose(), plan, [], {})
    tasks = [
        {"id": "001", **rn_files.ARCHITECTURE, "next": "generator"},
        {"id": "002", **rn_files.REFACTORING, "next": "refactorer"},
    ]
    assert (made, canceled) == (
        {**at_the_purpose(), "tasks": tasks, **PLANNED_WITH_NONE_COMPLETED},
        [],
    )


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
    """Given a steering at its inception with no purpose and no design, and the aim that the
    user agreed to, with the purpose and intent, and the flow they chose.
    When the aim is taken in.
    Then the steering holds the purpose and intent as given, beside the tree, the tasks, the
    decisions, and the chosen flow, and the new purpose waits for the architect, the rest for the
    decomposer."""
    held = rn_files.flowing(
        [], rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception"), with_ost=False
    )
    del held["design"]
    aim = {**rn_files.agreed(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, aim)
    want = {
        "ost": rn_files.ost(),
        "untold": True,
        "purpose": rn_files.PURPOSE,
        "tasks": [],
        "decisions": [rn_files.DECISION],
        "flow": rn_files.held_flow(
            [{"phase": "inception", "word": "given"}, *rn_files.HELD_AWAITING_PASS[1:]], "inception"
        ),
        "redesign": {"facts": ["an aim changed the purpose"]},
        "facts": ["an aim changed the tree, the flow's phases"],
    }
    assert made == want


def test_an_aim_with_no_purpose_keeps_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and a later aim with none, as at each
    role's result.
    When the aim is taken in.
    Then the steering holds the purpose and intent as held, as only the user's word changes
    them."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, rn_files.aim())
    want = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    del want["rn"]
    assert made == want


def test_an_aim_with_the_purpose_changed_replaces_the_one_held() -> None:
    """Given a steering holding the purpose and intent, and an aim with the intent changed, as the
    user agreed once their words changed what the work is for.
    When the aim is taken in.
    Then the steering holds the purpose and intent as the aim gives them, and the change waits for
    the architect, none for the decomposer."""
    held = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    made = taken_in(held, {**rn_files.aim(), "purpose": CHANGED})
    changed = {
        "purpose": CHANGED,
        "untold": True,
        "redesign": {"facts": ["an aim changed the purpose"]},
    }
    want = {**rn_files.steering(), **changed}
    del want["rn"]
    assert made == want


def test_an_aim_leaves_the_tasks_and_what_waits_on_a_design_or_plan_as_they_stand() -> None:
    """Given a steering with tasks, a fact that waits, one a decomposer was started with, one
    that waits for a design, and what the last plan says ends the work.
    When an aim that changes the decisions and the language alone is taken in.
    Then the steering holds each of them as it stood."""
    planning = {
        "end": rn_files.PLAN_END,
        "facts": ["a"],
        "asked": ["b"],
        "redesign": {"facts": ["c"]},
    }
    held: dict[str, Any] = {**rn_files.steering(), **planning}
    del held["rn"]
    aim = {**rn_files.aim(), "decisions": [], "flow": rn_files.told_flow(language="en")}
    want = {**held, "decisions": [], "flow": {**held["flow"], "language": "en"}}
    assert taken_in(held, aim) == want


def test_a_fact_that_waits_is_taken_once() -> None:
    """Given a steering where a fact waits.
    When that fact is taken again.
    Then it waits once."""
    held = {**rn_files.steering(), "facts": ["a"]}
    assert with_fact(held, "a") == held


def test_a_decomposer_started_again_is_given_what_it_had_and_what_came_since() -> None:
    """Given a steering with a fact that a decomposer was started with and one that came since.
    When a decomposer is started.
    Then it's started with both, and none waits for the plan after."""
    held = {**rn_files.steering(), "asked": ["a"], "facts": ["b"]}
    assert asked(held) == {**rn_files.steering(), "asked": ["a", "b"]}


def test_a_plan_takes_the_facts_its_decomposer_had() -> None:
    """Given a steering with a fact that a decomposer was started with and one that came since.
    When a plan is taken in.
    Then the fact it had is gone, and the one that came since still waits."""
    held = {**rn_files.steering(), "asked": ["a"], "facts": ["b"]}
    made, _ = planned(held, rn_files.plan(rn_files.tasks()), [], {})
    assert made == {**rn_files.steering(), "facts": ["b"], **PLANNED_WITH_NONE_COMPLETED}


def test_a_fact_that_a_decomposer_already_has_waits_again() -> None:
    """Given a steering with a fact that a decomposer was started with.
    When that fact is taken again.
    Then it waits for the next plan, as the plan still out may have missed it."""
    held = {**rn_files.steering(), "asked": ["a"]}
    assert with_fact(held, "a") == {**held, "facts": ["a"]}
