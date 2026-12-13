from __future__ import annotations

from typing import Any

import pytest
import rn_files
from fault import Wrong
from steering.record import LIMIT, marked, moved, taken_in


def test_a_first_aim_makes_the_steering_with_its_flow_at_the_hearing() -> None:
    """Given the work with no steering and no closed task, and the aim that the hearing gives as
    it starts: no tree, no task, no decision, and its flow with the line's starting words.
    When the aim is taken in.
    Then the steering holds no task and no decision, and its one flow of the hearing alone, its
    agreement awaited, the work standing in it, with those words, its version for the command to
    mark, and no task is canceled."""
    aim = {"tasks": [], "decisions": [], "flow": rn_files.told_flow(words=rn_files.STARTING_WORDS)}
    made, canceled = taken_in(None, aim, [])
    flow = rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_WORDS)
    want = {"tasks": [], "decisions": [], "flows": [flow]}
    assert (made, canceled) == (want, [])


def command(steering: dict[str, Any]) -> dict[str, Any]:
    return steering["tasks"][0]


def holding(stage: str | None = None, **fields: Any) -> dict[str, Any]:
    held = rn_files.steering(stage=stage)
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


REWORDED = "A command that prints one invoice from a statement file."


def test_an_aim_that_rewords_the_target_keeps_its_stage() -> None:
    """Given a steering whose target is in the user's hands.
    When an aim whose target in new words carries the stage trying is taken in.
    Then the steering's target holds the new words at the stage trying, as a reworded target is
    the same one."""
    aim = rn_files.aim()
    rn_files.target_of(aim).update(solution=REWORDED, stage="trying")
    made, _ = taken_in(rn_files.steering(stage="trying"), aim, [])
    assert rn_files.target_of(made) == {
        "solution": REWORDED,
        "assumptions": rn_files.target_of(aim)["assumptions"],
        "target": True,
        "stage": "trying",
    }


def test_a_reworded_target_at_another_stage_is_refused() -> None:
    """Given a steering whose target is in the user's hands.
    When an aim whose target in new words carries the stage enough is taken in.
    Then Wrong is raised, naming the new words, and telling to give a target in new words the
    stage of the target it rewords, or none for a new target."""
    aim = rn_files.aim()
    rn_files.target_of(aim).update(solution=REWORDED, stage="enough")
    with pytest.raises(Wrong) as refused:
        taken_in(rn_files.steering(stage="trying"), aim, [])
    assert str(refused.value) == (
        f"the aim changes the stage of the solution {REWORDED!r}; a stage is written by"
        " `steering mark` alone, so give each solution's stage as the steering holds it, and a"
        " target in new words the stage of the target it rewords, or none for a new target"
    )


def test_a_stage_on_new_words_with_no_target_mark_is_refused() -> None:
    """Given a steering whose target is in the user's hands.
    When an aim that keeps the solution at its stage with no target mark, and adds another in new
    words at the same stage with no target mark, is taken in.
    Then Wrong is raised, naming the new words, as only the target carries its stage into new
    words."""
    aim = rn_files.aim(target=False)
    rn_files.target_of(aim)["stage"] = "trying"
    aim["ost"]["opportunities"][1]["solutions"] = [
        {"solution": REWORDED, "assumptions": ["x"], "stage": "trying"}
    ]
    with pytest.raises(Wrong, match=f"changes the stage of the solution {REWORDED!r}"):
        taken_in(rn_files.steering(stage="trying"), aim, [])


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
        ("refactorer", {}, {"next": "refactorer"}),
    ],
    ids=["generator", "fixer", "refactorer"],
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
            {"next": "evaluator", "evaluated": 1},
            {"generator": MADE, "evaluator": GOOD},
            {"next": "refactorer", "evaluated": 2, "entry": None},
        ),
        ({"next": "fixer"}, {"fixer": FIXED}, {"next": "refactorer", "entry": None}),
        ({"next": "refactorer"}, {"refactorer": POINT}, {"next": "orchestrator"}),
        ({"next": "fixer"}, {"fixer": POINT}, {"next": "orchestrator"}),
        ({"next": "evaluator"}, {"generator": MADE}, {}),
    ],
    ids=["made", "point", "more", "good", "fixed", "refactor-point", "fix-point", "no-result"],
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
        ({"next": "refactorer"}, {"refactorer": MADE}),
        ({"next": "evaluator", "refactor": None}, {"generator": MADE, "evaluator": GOOD}),
        ({"next": "fixer", "refactor": None}, {"fixer": FIXED}),
    ],
    ids=["refactored", "good-with-no-refactoring", "fixed-with-no-refactoring"],
)
def test_a_task_that_ends_is_completed(fields: dict[str, Any], by_role: dict[str, Any]) -> None:
    """Given a steering whose command works in 01-content, refactored, or good or mended with no
    refactoring to take.
    When the steering is moved on.
    Then the command's task goes, the guide's is left, and the command comes back completed."""
    held = holding(entry="01-content", **fields)
    if fields.get("refactor", "") is None:
        del command(held)["refactor"]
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
    with pytest.raises(Wrong, match="trying, enough, inspected"):
        marked(rn_files.steering(), "waiting")


def hearing() -> dict[str, Any]:
    return rn_files.flowing([], [rn_files.held_flow(rn_files.HEARING, "hearing")], with_ost=False)


def test_the_aim_agreed_at_the_hearing_starts_each_task_at_its_stages_first_role() -> None:
    """Given a steering whose one flow holds the hearing alone, and the aim that the user agreed
    to: its tree, its decision, the requirements' task, the refactoring's task, and the basic flow
    as they chose it.
    When the aim is taken in.
    Then the steering holds the tree, each task with its id from 001 and its stage's first role,
    the generator, then the refactorer, the decision, and the flow that the user chose, still at
    the hearing, as steering moves it on after."""
    aim = rn_files.agreed()
    made, canceled = taken_in(hearing(), aim, [])
    tasks = [
        {**rn_files.ARCHITECTURE, "next": "generator"},
        {**rn_files.REFACTORING, "next": "refactorer"},
    ]
    flow = rn_files.held_flow(rn_files.HELD, "hearing")
    want = rn_files.flowing(tasks, [flow])
    del want["rn"]
    assert (made, canceled) == (want, [])


def in_the_design(**fields: Any) -> dict[str, Any]:
    task = {**rn_files.SKELETON, "next": "evaluator", "entry": "01-content", **fields}
    return rn_files.flowing([task], [rn_files.standing_at("design")])


def test_a_task_in_a_flow_that_the_aim_says_nothing_of_keeps_its_way() -> None:
    """Given a steering standing in the design, whose task waits on its evaluator in 01-content,
    once evaluated.
    When an aim that gives the task again by its id, with no next and no flow, is taken in.
    Then the steering holds the task where it was on its way, and the flow as it was."""
    held = in_the_design(evaluated=1)
    aim = {
        "ost": rn_files.ost(),
        "tasks": [{"id": "001", **rn_files.SKELETON}],
        "decisions": [rn_files.DECISION],
    }
    made, _ = taken_in(held, aim, [])
    del held["rn"]
    assert made == held


def test_a_round_past_the_limit_in_a_flow_is_refused() -> None:
    """Given a steering standing in the design, whose task waits on the orchestrator's weighing,
    its LIMIT Rounds evaluated.
    When an aim that has it made again is taken in.
    Then Wrong is raised, saying that a fixer mends what's left or a new task makes it again, as
    the limit holds in a flow as out of one."""
    held = in_the_design(next="orchestrator", evaluated=LIMIT)
    aim = {
        "ost": rn_files.ost(),
        "tasks": [{"id": "001", **rn_files.SKELETON, "next": "generator"}],
        "decisions": [rn_files.DECISION],
    }
    with pytest.raises(Wrong, match="say fixer to mend what they left, or leave it out"):
        taken_in(held, aim, [])


def test_a_made_round_in_a_flow_keeps_its_task_on_to_its_trial() -> None:
    """Given a steering standing in the design, whose task waits on its generator in 01-content.
    When the steering is moved on by the generator's result, its Round made.
    Then the steering holds the task with its evaluator next in 01-content, and no task comes back
    completed."""
    held = in_the_design(next="generator")
    made, completed = moved(held, results(generator=MADE))
    assert (made["tasks"], completed) == ([{**held["tasks"][0], "next": "evaluator"}], [])


def test_a_good_trial_in_a_flow_completes_its_task_with_the_round_counted() -> None:
    """Given a steering standing in the design, whose task waits on its evaluator in 01-content,
    once evaluated.
    When the steering is moved on by the evaluator's result with nothing more.
    Then the steering holds no task, and the task comes back completed, its evaluated Rounds at
    2."""
    held = in_the_design(evaluated=1)
    made, completed = moved(held, results(generator=MADE, evaluator=GOOD))
    task = {**held["tasks"][0], "evaluated": 2, "closed": "completed"}
    assert (made["tasks"], completed) == ([], [task])


def test_a_good_trial_in_a_flow_completes_a_task_that_names_a_refactoring() -> None:
    """Given a steering standing in development and tests, whose task names refactor-code and
    waits on its evaluator in 01-content, once evaluated.
    When the steering is moved on by the evaluator's result with nothing more.
    Then the steering holds no task, and the task comes back completed with no refactorer next,
    as the refactoring is a stage of its own."""
    task = {**rn_files.TASKS[0], "stage": "development-and-tests", "next": "evaluator"}
    held = rn_files.flowing(
        [{**task, "entry": "01-content", "evaluated": 1}],
        [rn_files.standing_at("development-and-tests")],
    )
    made, completed = moved(held, results(generator=MADE, evaluator=GOOD))
    closed = {
        "id": rn_files.COMMAND_ID,
        **task,
        "entry": "01-content",
        "evaluated": 2,
        "closed": "completed",
    }
    assert (made["tasks"], completed) == ([], [closed])


def test_a_flow_on_the_work_of_an_rn_with_no_flow_is_refused() -> None:
    """Given a steering that an rn with no flow wrote.
    When an aim that gives a flow is taken in.
    Then Wrong is raised, as that work goes on in no stage, as that rn left it."""
    aim = {**rn_files.aim(rn_files.tasks()), "flow": rn_files.told_flow(rn_files.CHOSEN)}
    with pytest.raises(Wrong, match="give the aim with no flow"):
        taken_in(rn_files.steering(), aim, [])
