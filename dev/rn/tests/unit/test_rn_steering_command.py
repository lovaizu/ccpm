from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace
from repo_files import git, write_files
from repository.todo import MARK
from role.command import main as role_main
from steering import words as view_words
from steering.closed import held as held_closed
from steering.command import USAGE, main

NAME = "20261126-invoice-from-statement"
FOLDER = f".rn/{NAME}"
NAMED = {"name": "2ページ目", "for": "長い明細も印刷できるようにするため"}
MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
MORE = {"result": "evaluated", "good": [], "more": [{"condition": "N1", "good_when": "x"}]}
RESTS_ON = ["The total has two decimals.", "The invoice fits one page."]


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    return rn_files.work_with_origin(str(tmp_path), NAME)


def steering(work: WorkPlace, value: Any) -> None:
    rn_files.write_json(work.steering, value)
    git(work.worktree, "add", "-A")
    git(work.worktree, "commit", "-q", "-m", "steering")


def call(work: WorkPlace, *argv: str, words: str = "") -> tuple[int, str, str]:
    # A list, as the command line gives it.
    given = [*argv[:1], FOLDER, *argv[1:]]
    return main(given, work.worktree, rn_files.RN, lambda: words, run)


def unchanged(work: WorkPlace) -> bool:
    return git(work.worktree, "status", "--porcelain") == ""


def planner_ends(work: WorkPlace, value: Any) -> tuple[int, str, str]:
    """The planner writes its plan and ends by its path."""
    rn_files.write_json(work.plan, value)
    given = {"agent_type": "rn:planner", "last_assistant_message": work.plan}
    return role_main(["ended"], json.dumps(given), rn_files.RN)


def planned(work: WorkPlace, *tasks: dict[str, Any]) -> tuple[int, str, str]:
    return planner_ends(work, rn_files.plan(list(tasks)))


def due_of(*lines: str) -> str:
    return "".join(lines)


def held(work: WorkPlace) -> Any:
    with open(work.steering, encoding="utf-8") as f:
        return json.load(f)


def test_the_first_aim_makes_the_steering_at_the_inception_and_commits_nothing(
    made: WorkPlace,
) -> None:
    """Given the work with no steering, and the aim that the inception gives as it starts, with its
    flow's language.
    When it's given to `steering aim`.
    Then the steering holds the inception's flow alone, standing in it, with this rn's version, not
    committed, as the orchestrator commits, the inception is due, and no task is closed."""
    before = git(made.worktree, "rev-parse", "HEAD")
    aim = {"decisions": [], "flow": rn_files.told_flow(language="en")}
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")
    assert call(made, "aim", words=json.dumps(aim)) == (0, "inception\n", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before
    want = {**rn_files.flowing([], flow, with_ost=False), "decisions": []}
    del want["design"]
    assert (held(made), os.path.exists(made.closed)) == (want, False)


def test_an_aim_keeps_the_tasks_and_the_flow(made: WorkPlace) -> None:
    """Given a steering in the construction with a task left there, and an aim with a decision and
    no flow.
    When it's given to `steering aim`.
    Then the steering holds the task and the flow as they stood, with the aim's decision, and the
    task is due to make."""
    steering(made, rn_files.steering((rn_files.COMMAND_ID,)))
    aim = {**rn_files.aim(), "decisions": ["Print in yen."]}
    want: dict[str, Any] = {**rn_files.steering((rn_files.COMMAND_ID,)), **aim}
    answer = call(made, "aim", words=json.dumps(aim))
    assert (answer, held(made)) == (
        (0, make("001", "code"), ""),
        want,
    )


def test_an_aim_that_gives_tasks_is_refused_and_changes_nothing(made: WorkPlace) -> None:
    """Given the walkthrough's steering, and an aim that gives its tasks.
    When it's given to `steering aim`.
    Then it gives 1 saying that the planner alone plans them, and changes nothing."""
    steering(made, rn_files.steering())
    aim = {**rn_files.aim(), "tasks": rn_files.tasks()}
    code, _, err = call(made, "aim", words=json.dumps(aim))
    assert (code, "which the planner alone plans" in err, unchanged(made)) == (1, True, True)


def test_a_task_the_plan_leaves_out_is_canceled_into_the_closed_tasks(made: WorkPlace) -> None:
    """Given a steering holding the command and the guide, and closed.json holding a task 003.
    When a plan that keeps the guide alone and adds a task is taken.
    Then the steering holds the guide and the new task 004, and closed.json holds 003, then the
    command, canceled."""
    steering(made, rn_files.steering())
    earlier = {**rn_files.tasks()[1], "id": "003", "closed": "completed"}
    rn_files.write_json(made.closed, {"tasks": [earlier]})
    new = {**NAMED, "task": "Print.", "kind": "code", "stage": "construction", "needs": []}
    code, _, _ = planned(made, *rn_files.tasks((rn_files.GUIDE_ID,)), new)
    assert [each["id"] for each in held(made)["tasks"]] == [rn_files.GUIDE_ID, "004"]
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert (code, closed) == (0, [earlier, {**rn_files.tasks()[0], "closed": "canceled"}])


def test_what_a_task_rests_on_closes_with_it(made: WorkPlace) -> None:
    """Given a steering whose command rests on something.
    When a plan that keeps the guide alone is taken.
    Then the closed tasks read back hold the command, canceled, with what it rests on."""
    at(made, rests_on=RESTS_ON)
    code, _, _ = planned(made, *rn_files.tasks((rn_files.GUIDE_ID,)))
    command = {**rn_files.tasks()[0], "rests_on": RESTS_ON, "closed": "canceled"}
    assert (code, held_closed(made, rn_files.SCHEMAS)) == (0, [command])


def test_what_the_aim_says_is_over_leaves_the_tree_for_the_closed_record(made: WorkPlace) -> None:
    """Given the walkthrough's steering, and closed.json as an older rn wrote it, holding a task
    alone.
    When an aim whose tree lacks the opportunity of the rules, and whose closed gives that one
    whole and the printing's with a solution set aside, is given to `steering aim`.
    Then the steering's tree is the aim's, the printing's opportunity still in it with its target,
    and closed.json holds the task as it was and both opportunities as given."""
    steering(made, rn_files.steering())
    earlier = {**rn_files.tasks()[1], "id": "003", "closed": "completed"}
    rn_files.write_json(made.closed, {"tasks": [earlier]})
    checked = {"solution": "The command checks each rule.", "assumptions": ["No rule is missed."]}
    form = {"solution": "A web form prints one invoice.", "assumptions": ["It opens anywhere."]}
    over = [
        {"opportunity": rn_files.RULES, "solutions": [checked]},
        {"opportunity": rn_files.PRINT, "solutions": [form]},
    ]
    tree = rn_files.ost()
    del tree["opportunities"][1]
    aim = {**rn_files.aim(), "ost": tree, "closed": over}
    code, _, _ = call(made, "aim", words=json.dumps(aim))
    changed = {"ost": tree, "facts": ["an aim changed the tree"]}
    assert (code, held(made)) == (0, {**rn_files.steering(), **changed})
    with open(made.closed, encoding="utf-8") as f:
        assert json.load(f) == {"tasks": [earlier], "opportunities": over}


def test_a_task_the_plan_says_is_completed_closes_into_the_closed_tasks(made: WorkPlace) -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 01-content.
    When a plan that keeps both tasks and says the command is completed is taken.
    Then closed.json holds the command, completed, and the command's Rounds are gone, as no role
    starts for it."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": MADE, "evaluator": MORE})
    done = {**rn_files.tasks()[0], "next": "completed"}
    assert planned(made, done, rn_files.tasks()[1]) == (0, "", "")
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    command = {**rn_files.tasks()[0], "next": "orchestrator", "entry": "01-content"}
    assert closed == [{**command, "evaluated": 1, "closed": "completed"}]
    assert not os.path.exists(rounds_of(made))


def round_holding(work: WorkPlace, results: dict[str, Any], entry: str = "01-content") -> None:
    os.makedirs(os.path.join(rounds_of(work), entry))
    for role, result in results.items():
        rn_files.write_json(os.path.join(rounds_of(work), entry, f"{role}.json"), result)


def planned_next(work: WorkPlace, next_: str) -> tuple[int, str, str]:
    return planned(work, {**rn_files.tasks()[0], "next": next_}, rn_files.tasks()[1])


@pytest.mark.parametrize(
    ("next_", "entry", "results", "told"),
    [
        ("generator", "01-content", {}, "generator"),
        ("evaluator", "01-content", {"generator": MADE}, "evaluator"),
        ("fixer", "01-fix", {}, "fixer"),
        ("orchestrator", "01-content", {"generator": POINT}, "generator"),
    ],
    ids=["generator-runs", "evaluator-runs", "fixer-runs", "point-answered"],
)
def test_a_plan_that_names_the_role_a_round_waits_on_keeps_the_round(
    made: WorkPlace, next_: str, entry: str, results: dict[str, Any], told: str
) -> None:
    """Given a command whose Round or Fix waits on its role, which still runs or asked a point.
    When a plan that names that role as the command's next is taken.
    Then the command keeps its Round or Fix."""
    at(made, next=next_, entry=entry)
    round_holding(made, results, entry)
    assert planned_next(made, told) == (0, "", "")
    assert command_of(made) == {**rn_files.tasks()[0], "next": told, "entry": entry}


def test_a_plan_that_names_another_role_lets_go_of_the_round(made: WorkPlace) -> None:
    """Given a command whose 01-content is made and waits on its evaluator.
    When a plan whose command names fixer as its next is taken.
    Then the command has its fixer next with no entry."""
    at(made, next="evaluator", entry="01-content")
    round_holding(made, {"generator": MADE})
    assert planned_next(made, "fixer") == (0, "", "")
    assert command_of(made) == {**rn_files.tasks()[0], "next": "fixer"}


@pytest.mark.parametrize(
    ("told", "kept"),
    [
        ({"next": "generator"}, {"next": "generator"}),
        ({}, {"next": "orchestrator", "entry": "01-content"}),
    ],
    ids=["made-again", "still-weighed"],
)
def test_a_plan_takes_a_weighed_round_on_only_where_it_names_a_role(
    made: WorkPlace, told: dict[str, Any], kept: dict[str, Any]
) -> None:
    """Given a command waiting on the orchestrator's weighing of what 01-content's evaluator found.
    When a plan whose command names generator as its next, or no next, is taken.
    Then the command has its generator next with no entry, or still waits on the weighing of
    01-content."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": MADE, "evaluator": MORE})
    assert planned(made, {**rn_files.tasks()[0], **told}, rn_files.tasks()[1]) == (0, "", "")
    assert command_of(made) == {**rn_files.tasks()[0], "evaluated": 1, **kept}


def test_a_plan_that_completes_a_task_with_no_result_keeps_the_planner_going(
    made: WorkPlace,
) -> None:
    """Given the guide as the only task left, never started.
    When a plan that says the guide is completed is given.
    Then it gives 2 naming the guide and what to do instead, and changes nothing in the
    steering."""
    steering(made, rn_files.steering((rn_files.GUIDE_ID,)))
    assert planned(made, {**rn_files.tasks()[1], "next": "completed"}) == (
        2,
        "",
        (
            "role: task 002 has made nothing to complete, as no Round or Fix of it holds a"
            " role's result; leave it out to cancel it, or keep it with no next to have it made:"
            f" {rn_files.TASKS[1]['task']}\n"
        ),
    )
    assert held(made) == rn_files.steering((rn_files.GUIDE_ID,))


@pytest.mark.parametrize(
    ("words", "says"),
    [("{", "the aim isn't JSON"), (json.dumps({}), "aim.schema.json: /decisions: is required")],
    ids=["not-json", "schema"],
)
def test_an_aim_that_can_not_be_taken_in_is_refused_and_changes_nothing(
    made: WorkPlace, words: str, says: str
) -> None:
    """Given the walkthrough's steering, and an aim that isn't JSON or leaves its schema.
    When it's given to `steering aim`.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = call(made, "aim", words=words)
    assert (code, says in err, unchanged(made)) == (1, True, True)


@pytest.mark.parametrize(
    ("value", "says"),
    [
        ({"tasks": []}, "plan.schema.json: /end: is required"),
        (rn_files.plan([{**rn_files.tasks()[0], "next": "generator"}]), "has had its 2"),
        (rn_files.plan([{**rn_files.TASKS[0], "id": "000"}]), "no task left has the id"),
        (rn_files.plan([{**rn_files.TASKS[0], "stage": "architecture"}]), "doesn't take"),
    ],
    ids=["schema", "past-the-limit", "no-id", "no-stage"],
)
def test_a_plan_that_can_not_be_taken_keeps_the_planner_going_and_changes_nothing(
    made: WorkPlace, value: Any, says: str
) -> None:
    """Given a steering whose command has had its evaluated Rounds, and a plan that leaves its
    schema, makes the command again, names an id that no task left has, or a stage that the flow
    doesn't take.
    When the planner ends on it.
    Then it gives 2 saying why, and changes nothing in the steering."""
    at(made, next="orchestrator", entry="02-content", evaluated=2)
    before = held(made)
    code, _, err = planner_ends(made, value)
    assert (code, says in err, held(made)) == (2, True, before)


def test_a_mark_that_can_not_be_is_refused_and_changes_nothing(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its tasks left in the construction.
    When the work is marked signed.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = call(made, "mark", "signed")
    assert (code, "only an inspection that awaits its pass is signed" in err, unchanged(made)) == (
        1,
        True,
        True,
    )


def test_whats_due_is_read_from_the_steering(made: WorkPlace) -> None:
    """Given the walkthrough's steering.
    When `steering due` runs.
    Then the command is due to make."""
    steering(made, rn_files.steering())
    assert call(made, "due") == (0, f"{make('001', 'code')}{GUIDE_DUE}", "")


def test_a_steering_out_of_its_schema_is_refused(made: WorkPlace) -> None:
    """Given a steering with no tasks.
    When `steering due` runs.
    Then it gives 1 naming the place."""
    value = rn_files.steering()
    del value["tasks"]
    steering(made, value)
    code, _, err = call(made, "due")
    assert (code, "/tasks: is required" in err) == (1, True)


def test_a_mark_on_the_work_with_no_steering_is_refused(made: WorkPlace) -> None:
    """Given the work with no steering yet.
    When the work is marked signed.
    Then it gives 1 saying that no steering lies there."""
    code, _, err = call(made, "mark", "signed")
    assert (code, "no the steering lies there" in err) == (1, True)


@pytest.mark.parametrize(
    "argv",
    [
        (),
        ("push", FOLDER),
        ("due",),
        ("aim",),
        ("design",),
        ("mark", FOLDER),
        ("mark", FOLDER, "handed"),
    ],
)
def test_arguments_of_another_form_give_the_usage(argv: Sequence[str]) -> None:
    """Given no subcommand, one that isn't steering's, too few arguments, or a mark of an older rn.
    When steering runs.
    Then it gives 2 with the usage."""
    assert main(argv, "/", rn_files.RN, str, run) == (2, "", USAGE)


def make(key: str, kind: str, next_: str = "generator") -> str:
    return f"make\t{key}\t{kind}\t{next_}\n"


GUIDE_DUE = make(rn_files.GUIDE_ID, "readme")


def rounds_of(work: WorkPlace) -> str:
    return os.path.join(work.tasks, rn_files.COMMAND_ID)


def at(work: WorkPlace, **fields: Any) -> None:
    value = rn_files.steering()
    value["tasks"][0].update(fields)
    steering(work, value)


def command_of(work: WorkPlace) -> Any:
    return held(work)["tasks"][0]


def practice_of(kind: str) -> str:
    return os.path.join(rn_files.PRACTICES, kind)


def given(made: WorkPlace, role: str, *things: tuple[str, str]) -> str:
    # The evaluator isn't told what the task is for.
    told = role != "evaluator"
    what_for = [("For", rn_files.TASKS[0]["for"])] if told else []
    lines = [("Worktree", made.worktree), ("Task", rn_files.TASKS[0]["task"]), *what_for, *things]
    return role + "\n" + "".join(f"{name}: {value}\n" for name, value in lines)


def kept(made: WorkPlace, place: str, folder: str) -> list[tuple[str, str]]:
    return [
        ("Steering", made.steering),
        ("Kind", "code"),
        (place, folder),
        ("Best practice", practice_of("code")),
        ("Best practice", practice_of("test-implementation")),
    ]


def test_a_round_of_content_starts_in_a_new_folder_and_again_in_the_same(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its command not started.
    When its next role is started, then again once `steering stop` says that a stop cut it off.
    Then each gives its generator, 01-content, and the best practices of code and
    test-implementation, as the construction makes both, and the steering holds 01-content
    as its entry."""
    at(made)
    folder = os.path.join(rounds_of(made), "01-content")
    want = (0, given(made, "generator", *kept(made, "Round", folder)), "")
    first = call(made, "start", rn_files.COMMAND_ID)
    assert call(made, "stop")[0] == 0
    assert (first, call(made, "start", rn_files.COMMAND_ID)) == (want, want)
    assert (os.path.isdir(folder), command_of(made)["entry"]) == (True, "01-content")


def test_a_start_of_a_role_but_the_fixer_reads_nothing_on_stdin(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its command not started, and a stdin that no read may
    take, as the orchestrator gives words only to a Fix.
    When its next role is started.
    Then it gives its generator and 01-content, with stdin unread."""

    def unread() -> str:
        raise AssertionError("stdin was read")

    at(made)
    folder = os.path.join(rounds_of(made), "01-content")
    given_argv = ("start", FOLDER, rn_files.COMMAND_ID)
    assert main(given_argv, made.worktree, rn_files.RN, unread, run) == (
        0,
        given(made, "generator", *kept(made, "Round", folder)),
        "",
    )


def test_a_round_made_again_starts_past_the_last(made: WorkPlace) -> None:
    """Given a command whose 01-content and 02-fix are made, and that the orchestrator has made
    again.
    When its next role is started.
    Then it's 03-content."""
    at(made, next="generator", evaluated=1)
    rn_files.write_json(os.path.join(rounds_of(made), "01-content", "generator.json"), MADE)
    os.makedirs(os.path.join(rounds_of(made), "02-fix"))
    code, out, _ = call(made, "start", rn_files.COMMAND_ID)
    assert (code, f"Round: {os.path.join(rounds_of(made), '03-content')}" in out) == (0, True)


def test_the_evaluator_judges_its_round_by_the_conditions_alone(made: WorkPlace) -> None:
    """Given a command whose 01-content is made, its evaluator next.
    When its next role is started.
    Then it gives the evaluator, the work, 01-content, and judges-by.json there, holding the
    conditions of code and of test-implementation, each under its kind, the outcome, and the
    target solution with its assumptions."""
    at(made, next="evaluator", entry="01-content")
    folder = os.path.join(rounds_of(made), "01-content")
    os.makedirs(folder)
    judges = os.path.join(folder, "judges-by.json")
    want = given(made, "evaluator", ("Round", folder), ("Judges by", judges))
    want = want.replace("evaluator\n", f"evaluator\nWork: {made.folder}\n", 1)
    assert call(made, "start", rn_files.COMMAND_ID) == (0, want, "")
    solution = rn_files.ost()["opportunities"][0]["solutions"][0]
    with open(judges, encoding="utf-8") as f:
        assert json.load(f) == {
            "goals": {
                "code": rn_files.judged_by("code"),
                "test-implementation": rn_files.judged_by("test-implementation"),
            },
            "outcome": rn_files.OUTCOME,
            "solution": rn_files.SOLUTION,
            "assumptions": solution["assumptions"],
        }


def test_a_weighing_takes_the_folder_of_the_tasks_rounds(made: WorkPlace) -> None:
    """Given a command waiting on the orchestrator's weighing of 01-content, which holds a
    generator's result and an evaluator's findings.
    When its next role is started.
    Then it gives the weighing, with the folder of all the task's Rounds, as the orchestrator
    weighs each fact of them itself, and changes nothing."""
    at(made, next="orchestrator", entry="01-content")
    folder = os.path.join(rounds_of(made), "01-content")
    for role in ("generator", "evaluator"):
        rn_files.write_json(os.path.join(folder, f"{role}.json"), {"result": "x"})
    before = held(made)
    assert call(made, "start", rn_files.COMMAND_ID) == (
        0,
        f"orchestrator\t{rounds_of(made)}{os.sep}\n",
        "",
    )
    assert held(made) == before


def test_a_fix_starts_with_the_problem_in_its_words(made: WorkPlace) -> None:
    """Given a command that the orchestrator keeps to mend, its 01-content made.
    When its next role is started with the problem's words on stdin.
    Then it gives the fixer, 02-fix, and the best practices of code and test-implementation, with
    problem.md holding them."""
    at(made, next="fixer")
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    folder = os.path.join(rounds_of(made), "02-fix")
    assert call(made, "start", rn_files.COMMAND_ID, words="The total is off.") == (
        0,
        given(made, "fixer", *kept(made, "Fix", folder)),
        "",
    )
    with open(os.path.join(folder, "problem.md"), encoding="utf-8") as f:
        assert f.read() == "The total is off.\n"


@pytest.mark.parametrize(
    ("role", "stage"),
    [
        ("generator", "construction"),
        ("fixer", "construction"),
        ("refactorer", "refactoring"),
    ],
)
def test_each_role_that_changes_a_deliverable_is_given_what_it_rests_on(
    made: WorkPlace, role: str, stage: str
) -> None:
    """Given a command that rests on two things, its generator, its fixer, or its refactorer
    next.
    When its next role is started.
    Then the role is given what the task is for, then each of the two, a line each, right after the
    task."""
    task = {**rn_files.TASKS[0], "stage": stage, "next": role, "rests_on": RESTS_ON}
    steering(made, rn_files.flowing([task], rn_files.standing_at(stage)))
    code, out, _ = call(made, "start", rn_files.COMMAND_ID, words="The total is off.")
    rests_on = [("Rests on", each) for each in RESTS_ON]
    want = given(made, role, *rests_on, ("Steering", made.steering))
    assert (code, out[: len(want)]) == (0, want)


def test_the_evaluator_is_never_given_what_its_deliverable_rests_on(made: WorkPlace) -> None:
    """Given a command that rests on something, its 01-content made, its evaluator next.
    When its next role is started.
    Then the evaluator is given the work, 01-content, and judges-by.json alone, and judges-by.json
    holds none of it, as the evaluator tries the command with only what its people have."""
    at(made, next="evaluator", entry="01-content", rests_on=RESTS_ON)
    folder = os.path.join(rounds_of(made), "01-content")
    os.makedirs(folder)
    judges = os.path.join(folder, "judges-by.json")
    want = given(made, "evaluator", ("Round", folder), ("Judges by", judges))
    want = want.replace("evaluator\n", f"evaluator\nWork: {made.folder}\n", 1)
    assert call(made, "start", rn_files.COMMAND_ID) == (0, want, "")
    with open(judges, encoding="utf-8") as f:
        assert set(json.load(f)) == {"goals", "outcome", "solution", "assumptions"}


@pytest.mark.parametrize(
    ("fields", "task", "words", "says"),
    [
        ({}, "009", "", "no task has the id"),
        ({"next": "fixer"}, rn_files.COMMAND_ID, " ", "the problem's words are empty"),
        ({"kind": "poster"}, rn_files.COMMAND_ID, "", "no best practice of the kind 'poster'"),
        ({"next": "evaluator"}, rn_files.COMMAND_ID, "", "no Round to evaluate"),
    ],
    ids=["unnamed", "no-words", "no-practice", "no-round"],
)
def test_a_start_that_can_not_be_is_refused(
    made: WorkPlace, fields: dict[str, Any], task: str, words: str, says: str
) -> None:
    """Given an id that no task has, mended with no words, of a kind rn has no best
    practice of, or with its evaluator next and no Round made.
    When its next role is started.
    Then it gives 1 saying why."""
    at(made, **fields)
    code, _, err = call(made, "start", task, words=words)
    assert (code, says in err) == (1, True)


def test_a_steering_of_another_version_in_this_rns_form_keeps_its_version_until_an_aim(
    made: WorkPlace,
) -> None:
    """Given a steering that an rn before 0.13.0 wrote, naming no version, in this rn's form.
    When `steering due` runs, then `steering aim` takes an aim.
    Then `due` is due to make and leaves the steering as it was, and the aim marks it with this
    rn's version."""
    value = rn_files.steering()
    del value["rn"]
    steering(made, value)
    now = rn_files.steering()["rn"]
    assert call(made, "due") == (0, f"{make('001', 'code')}{GUIDE_DUE}", "")
    assert held(made) == value
    assert call(made, "aim", words=json.dumps(rn_files.aim()))[0] == 0
    assert held(made)["rn"] == now


def test_records_of_another_version_out_of_this_rns_form_are_named(made: WorkPlace) -> None:
    """Given a steering of another version, and a Fix whose result an earlier fixer wrote.
    When `steering due` runs.
    Then it gives 1 naming the version and each record to bring into this rn's form, and
    changes nothing."""
    steering(made, {**rn_files.steering(), "rn": "0.0.1"})
    folder = os.path.join(rounds_of(made), "01-fix")
    rn_files.write_json(os.path.join(folder, "fixer.json"), {"result": "fixed", "files": []})
    git(made.worktree, "add", "-A")
    git(made.worktree, "commit", "-q", "-m", "fix")
    code, _, err = call(made, "due")
    assert (code, "written by rn 0.0.1" in err, "fixer.json" in err) == (1, True, True)
    assert unchanged(made)


def test_a_steering_of_another_version_that_is_not_json_is_refused(made: WorkPlace) -> None:
    """Given a steering that isn't JSON.
    When `steering due` runs.
    Then it gives 1 naming its path."""
    os.makedirs(made.folder, exist_ok=True)
    with open(made.steering, "w", encoding="utf-8") as f:
        f.write("{")
    code, _, err = call(made, "due")
    assert (code, "steering.json: isn't JSON" in err) == (1, True)


def test_closed_tasks_of_another_version_out_of_this_rns_form_are_named(made: WorkPlace) -> None:
    """Given a steering of another version, and closed.json whose task has no id.
    When `steering due` runs.
    Then it gives 1 naming closed.json, and changes nothing."""
    steering(made, {**rn_files.steering(), "rn": "0.0.1"})
    rn_files.write_json(made.closed, {"tasks": [{**rn_files.TASKS[0], "closed": "completed"}]})
    git(made.worktree, "add", "-A")
    git(made.worktree, "commit", "-q", "-m", "closed")
    code, _, err = call(made, "due")
    assert (code, "closed.json" in err, unchanged(made)) == (1, True, True)


def test_a_weighing_that_an_older_rn_wrote_is_read_as_the_orchestrators(made: WorkPlace) -> None:
    """Given a steering of another version whose tasks name no needs, the command waiting on next
    weigh, as an older rn wrote the orchestrator's weighing, with a Round in 01-content.
    When `steering due` runs, then the command's next role is started.
    Then the command is due to the orchestrator, which is given the folder of its Rounds, the guide
    waits, no plan is due, as the work has no purpose to design by, and the steering stays as it
    was."""
    value = rn_files.older()
    value["rn"] = "0.14.1"
    value["tasks"][0].update(next="weigh", entry="01-content")
    steering(made, value)
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    waits = f"waits\t{rn_files.GUIDE_ID}\tits needs aren't named yet\n"
    due = f"{make('001', 'code', 'orchestrator')}{waits}"
    assert call(made, "due") == (0, due, "")
    assert call(made, "start", rn_files.COMMAND_ID) == (
        0,
        f"orchestrator\t{rounds_of(made)}{os.sep}\n",
        "",
    )
    assert unchanged(made)


def test_a_work_whose_tasks_name_no_needs_is_planned_once(made: WorkPlace) -> None:
    """Given a steering of this rn's version number, its design settled, whose tasks name no needs,
    neither under way.
    When a planner is started with nothing on stdin, and its plan of those tasks is taken.
    Then it's started with a fact that says so, and after the plan no fact waits and each task is
    due to make."""
    steering(made, {**rn_files.older(), "design": rn_files.SETTLED})
    code, out, _ = asks(made, "")
    assert (code, "Fact: some tasks name no needs yet\n" in out) == (0, True)
    assert planned(made, *rn_files.tasks()) == (0, "", "")
    assert "facts" not in held(made)
    assert call(made, "due")[1].startswith(f"{make('001', 'code')}{GUIDE_DUE}")


def test_a_closed_task_that_an_older_rn_wrote_with_weigh_is_read(made: WorkPlace) -> None:
    """Given a steering of another version, and closed.json whose task closed with next weigh,
    as an older rn wrote it.
    When a plan that adds a task is taken.
    Then the new task takes the id past the closed one, and closed.json keeps it as it was."""
    steering(made, {**rn_files.steering(ids=()), "rn": "0.14.1"})
    earlier = {**rn_files.tasks()[0], "next": "weigh", "closed": "canceled"}
    rn_files.write_json(made.closed, {"tasks": [earlier]})
    code, _, _ = planned(made, rn_files.TASKS[0])
    assert (code, [each["id"] for each in held(made)["tasks"]]) == (0, ["002"])
    with open(made.closed, encoding="utf-8") as f:
        assert json.load(f) == {"tasks": [earlier]}


def test_a_stage_that_the_agreeing_aim_takes_is_not_skipped_before_its_plan(
    made: WorkPlace,
) -> None:
    """Given a work at its inception with a task of the construction planned, and the aim that
    the user agreed to, whose stages take the architecture before it.
    When it's given to `steering aim`, then a planner is started and its plan with the
    architecture's task is taken.
    Then the work stays at the inception until the plan, which is due first with what the aim
    changed, and stands in the architecture after it."""
    command = {**rn_files.TASKS[0], "next": "generator"}
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([command], opening, False))
    stages = [{"stage": "architecture"}, {"stage": "construction"}, {"stage": "inspection"}]
    aim = {**rn_files.aim(), "flow": rn_files.told_flow(stages)}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    assert (code, out.split("\n")[:2]) == (0, ["plan", "waits\t001\tthe plan"])
    assert held(made)["facts"] == ["an aim changed the tree, the flow's stages"]
    asks(made, "")
    assert planned(made, {"id": "001", **rn_files.TASKS[0]}, rn_files.SOFTWARE_DESIGN) == (
        0,
        "",
        "",
    )
    assert held(made)["flow"]["at"] == "architecture"


def test_an_aim_whose_stages_leave_out_a_planned_tasks_stage_is_taken(made: WorkPlace) -> None:
    """Given a work at its inception with a task of the refactoring planned and under way, and
    the aim that the user agreed to, whose stages leave the refactoring out.
    When it's given to `steering aim`, then the task's next role is started, before and after a
    planner is.
    Then the steering holds the aim's stages, the change waits as a fact, and the task waits for the
    plan each time."""
    task = {**rn_files.REFACTORING, "entry": "01-content", "next": "refactorer"}
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([task], opening, False))
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    names = ["architecture", "construction", "inspection"]
    stages = [{"stage": each} for each in names]
    aim = {**rn_files.aim(), "flow": rn_files.told_flow(stages)}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    assert (code, out.split("\n")[:2]) == (0, ["plan", "waits\t001\tthe plan"])
    assert held(made)["facts"] == ["an aim changed the tree, the flow's stages"]
    assert [each["stage"] for each in held(made)["flow"]["stages"]] == [
        "inception",
        *names,
    ]
    before = call(made, "start", "001")
    asks(made, "")
    after = call(made, "start", "001")
    refused = "task 001 waits for the plan"
    assert (before[0], refused in before[2], after[0], refused in after[2]) == (1, True, 1, True)


def todo_left(made: WorkPlace) -> None:
    write_files(made.worktree, {rn_files.GUIDE: f"# Guide\n\n{MARK} the rules.\n"})


def test_a_claim_of_the_work_whole_with_a_todo_left_is_refused(made: WorkPlace) -> None:
    """Given a steering standing in the inspection, with no task left, and the work's guide still
    holding a `TODO(rn@ccpm):`.
    When the work is marked signed.
    Then it gives 1 naming the TODO's place, and changes nothing, as nothing reaches the user as
    whole while a part of it is missing."""
    todo_left(made)
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    code, _, err = call(made, "mark", "signed")
    named = f"marked `{MARK}`, at {rn_files.GUIDE}:3: {MARK} the rules." in err
    assert (code, named, unchanged(made)) == (1, True, True)


def test_the_inspections_pass_ends_the_flow(made: WorkPlace) -> None:
    """Given a steering standing in the inspection, its pass awaited, with no task left.
    When the work is marked signed.
    Then the flow has ended, and its end is due."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    flow = rn_files.standing_at(None)
    assert call(made, "mark", "signed") == (0, "ended\n", "")
    assert held(made) == rn_files.flowing([], flow)


def test_a_new_target_after_the_flow_ended_opens_its_inception_in_its_place(
    made: WorkPlace,
) -> None:
    """Given a steering whose flow has ended, and the aim that opens a new target's inception, with
    the tree as held and the language alone.
    When it's given to `steering aim`.
    Then the steering's flow is the inception alone in the ended one's place, standing in it, and
    the inception is due."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    aim = {
        "ost": rn_files.ost(),
        "decisions": [rn_files.DECISION],
        "flow": rn_files.told_flow(),
    }
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    due = "plan\ninception\n"
    assert call(made, "aim", words=json.dumps(aim)) == (0, due, "")
    changed = {"facts": ["an aim changed the flow's stages"]}
    assert held(made) == {**rn_files.flowing([], opening), **changed}


def test_an_older_rns_work_in_the_users_hands_goes_on_along_its_course(made: WorkPlace) -> None:
    """Given a steering that an older rn wrote with no flow, its target in the user's hands and no
    task left.
    When `steering due` runs.
    Then the inspection is due in the course of the inception, the construction, and the
    inspection, as no stage waits on the user's word now, and the steering stays as it was."""
    steering(made, rn_files.older(ids=(), stage="trying"))
    assert call(made, "due") == (0, "inspect\n", "")
    assert unchanged(made)


def test_a_work_that_waited_on_the_users_word_goes_on(made: WorkPlace) -> None:
    """Given a steering of rn 0.19.0, standing in the construction with what it made in the
    user's hands and no task left.
    When `steering due` runs, then the work is marked signed.
    Then the inspection is due, leaving the steering as it was, and then the flow has ended."""
    older_stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": "handed"},
        {"stage": "inspection", "word": "awaited"},
    ]
    held_by_older = rn_files.flowing([], rn_files.older_flow("development-and-tests", older_stages))
    steering(made, held_by_older)
    assert call(made, "due") == (0, "inspect\n", "")
    assert unchanged(made)
    ended = rn_files.standing_at(None, stages=rn_files.COURSE, language="ja")
    assert call(made, "mark", "signed") == (0, "ended\n", "")
    assert held(made) == rn_files.flowing([], ended)


def test_a_refactoring_of_code_in_a_flow_takes_each_best_practice_that_made_it(
    made: WorkPlace,
) -> None:
    """Given a steering standing in the refactoring of the basic flow, whose task of code waits
    on its refactorer.
    When its next role is started.
    Then it gives the refactorer, 01-refactor, refactor-code, and the best practices of
    software-design, test-design, code, and test-implementation, each as the kind's."""
    task = {**rn_files.REFACTORING, "next": "refactorer"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    folder = os.path.join(rounds_of(made), "01-refactor")
    kinds = ("software-design", "test-design", "code", "test-implementation")
    lines = [
        ("Worktree", made.worktree),
        ("Task", rn_files.REFACTORING["task"]),
        ("For", rn_files.REFACTORING["for"]),
        ("Steering", made.steering),
        ("Kind", "code"),
        ("Round", folder),
        ("Refactor best practice", practice_of("refactor-code")),
        *[("Kind's best practice", practice_of(kind)) for kind in kinds],
    ]
    want = "refactorer\n" + "".join(f"{name}: {value}\n" for name, value in lines)
    assert call(made, "start", rn_files.COMMAND_ID) == (0, want, "")


def in_the_design(made: WorkPlace, **fields: Any) -> str:
    task = {**rn_files.SOFTWARE_DESIGN, **fields}
    steering(made, rn_files.flowing([task], rn_files.standing_at("architecture")))
    return os.path.join(rounds_of(made), "01-content")


def test_a_round_of_the_design_takes_the_software_design_and_the_test_design(
    made: WorkPlace,
) -> None:
    """Given a steering standing in the architecture of the basic flow, whose one task waits on its
    generator.
    When its next role is started.
    Then it gives the generator, 01-content, and the best practices of software-design and
    test-design, in that order."""
    folder = in_the_design(made, next="generator")
    lines = [
        ("Worktree", made.worktree),
        ("Task", rn_files.SOFTWARE_DESIGN["task"]),
        ("For", rn_files.SOFTWARE_DESIGN["for"]),
        ("Steering", made.steering),
        ("Kind", "software-design"),
        ("Round", folder),
        ("Best practice", practice_of("software-design")),
        ("Best practice", practice_of("test-design")),
    ]
    want = "generator\n" + "".join(f"{name}: {value}\n" for name, value in lines)
    assert call(made, "start", rn_files.COMMAND_ID) == (0, want, "")


def test_a_round_of_the_design_is_judged_by_each_of_its_kinds(made: WorkPlace) -> None:
    """Given a steering standing in the architecture of the basic flow, whose one task's 01-content
    is made, its evaluator next.
    When its next role is started.
    Then it gives the evaluator, the work, 01-content, and judges-by.json there, holding the
    conditions of software-design and of test-design, each under its kind, the outcome, and the
    target solution with its assumptions."""
    folder = in_the_design(made, next="evaluator", entry="01-content")
    os.makedirs(folder)
    judges = os.path.join(folder, "judges-by.json")
    lines = [
        ("Work", made.folder),
        ("Worktree", made.worktree),
        ("Task", rn_files.SOFTWARE_DESIGN["task"]),
        ("Round", folder),
        ("Judges by", judges),
    ]
    want = "evaluator\n" + "".join(f"{name}: {value}\n" for name, value in lines)
    assert call(made, "start", rn_files.COMMAND_ID) == (0, want, "")
    solution = rn_files.target_of({"ost": rn_files.ost()})
    with open(judges, encoding="utf-8") as f:
        assert json.load(f) == {
            "goals": {
                "software-design": rn_files.judged_by("software-design"),
                "test-design": rn_files.judged_by("test-design"),
            },
            "outcome": rn_files.OUTCOME,
            "solution": rn_files.SOLUTION,
            "assumptions": solution["assumptions"],
        }


def test_an_aim_whose_purpose_has_no_intent_is_refused(made: WorkPlace) -> None:
    """Given the walkthrough's steering, and an aim whose purpose says what the user wants to do
    but not why.
    When it's given to `steering aim`.
    Then it gives 1 naming the purpose's why as required, and changes nothing."""
    steering(made, rn_files.steering())
    aim = {**rn_files.aim(), "purpose": {"what": rn_files.PURPOSE["what"]}}
    code, _, err = call(made, "aim", words=json.dumps(aim))
    assert (code, "/purpose/why: is required" in err, unchanged(made)) == (1, True, True)


def test_a_task_planned_at_the_inception_starts_before_the_stages_are_agreed(
    made: WorkPlace,
) -> None:
    """Given a work at its inception, with no tree and no stage agreed.
    When a plan gives it a task of the construction, and the task's generator is started.
    Then the inception and the task are due, and the generator is given the best practice of the
    task's kind, then code's of its test."""
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([], opening, False))
    assert planned(made, rn_files.TASKS[0]) == (0, "", "")
    assert call(made, "due") == (0, due_of("inception\n", make("001", "code")), "")
    folder = os.path.join(rounds_of(made), "01-content")
    assert call(made, "start", rn_files.COMMAND_ID) == (
        0,
        given(made, "generator", *kept(made, "Round", folder)),
        "",
    )


def test_an_evaluator_at_the_inception_judges_with_no_outcome_and_no_target(
    made: WorkPlace,
) -> None:
    """Given a work at its inception with no tree, and a task it took whose 01-content is made,
    its evaluator next.
    When its next role is started.
    Then judges-by.json holds the conditions alone."""
    task = {**rn_files.TASKS[0], "next": "evaluator", "entry": "01-content"}
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([task], flow, False))
    folder = os.path.join(rounds_of(made), "01-content")
    os.makedirs(folder)
    assert call(made, "start", rn_files.COMMAND_ID)[0] == 0
    with open(os.path.join(folder, "judges-by.json"), encoding="utf-8") as f:
        assert set(json.load(f)) == {"goals"}


def asks(work: WorkPlace, words: str) -> tuple[int, str, str]:
    return call(work, "plan", words=words)


def planner_start(work: WorkPlace, *facts: str) -> str:
    lines = [("Worktree", work.worktree), ("Steering", work.steering), ("Closed", work.closed)]
    lines += [*[("Fact", each) for each in facts], ("Plan", work.plan)]
    return "planner\n" + "".join(f"{name}: {value}\n" for name, value in lines)


def test_the_planner_is_started_with_each_fact_and_again_after_a_stop(made: WorkPlace) -> None:
    """Given the walkthrough's steering.
    When a planner is started with a fact over two lines, then, once `steering stop` says that a
    stop cut it off, again with nothing on stdin.
    Then each gives the planner's start with the fact on one line, then what's due, the plan's
    folder is there, and the steering holds the fact as asked."""
    steering(made, rn_files.steering())
    due = due_of(make("001", "code"), GUIDE_DUE)
    want = (0, f"{planner_start(made, 'Print in yen.')}\n{due}", "")
    first = asks(made, "Print\nin yen.\n")
    call(made, "stop")
    assert (first, asks(made, "")) == (want, want)
    assert os.path.isdir(os.path.dirname(made.plan))
    assert held(made) == {
        **rn_files.steering(),
        "asked": ["Print\nin yen."],
        "running": [{"part": "planner"}],
    }


def test_a_fact_given_while_a_plan_is_out_is_given_to_the_next_planner(made: WorkPlace) -> None:
    """Given the walkthrough's steering and a planner started with a fact, its plan still out.
    When another fact is given, the planner's plan is taken, and a planner is started.
    Then the second fact starts none as it's given, giving what's due alone, and the next
    planner is started with it alone."""
    steering(made, rn_files.steering())
    asks(made, "Print in yen.")
    tasks_due = [make("001", "code"), GUIDE_DUE]
    assert asks(made, "Add a second page.") == (0, due_of(*tasks_due), "")
    planned(made, *rn_files.tasks())
    start = planner_start(made, "Add a second page.")
    assert asks(made, "") == (0, f"{start}\n{due_of(*tasks_due)}", "")


def test_a_planner_is_not_started_with_no_fact(made: WorkPlace) -> None:
    """Given the walkthrough's steering, with no fact waiting.
    When a planner is started with nothing on stdin.
    Then it gives 1 asking for the fact, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = asks(made, " \n")
    assert (code, "no fact waits for a plan" in err, unchanged(made)) == (1, True, True)


def test_a_planner_is_not_started_once_the_flow_has_ended(made: WorkPlace) -> None:
    """Given a steering whose flow has ended.
    When a planner is started with a fact.
    Then it gives 1 saying to open the flow anew, and changes nothing."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    code, _, err = asks(made, "Add a second page.")
    assert (code, "open it anew" in err, unchanged(made)) == (1, True, True)


def test_a_task_not_under_way_starts_only_once_the_planner_is_asked(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a fact that waits and no plan out, its command with a
    Round begun and its guide with none.
    When each task's next role is started, then a planner, then the guide's again.
    Then the command's starts, and the guide's is refused until the planner is asked."""
    value: dict[str, Any] = {**rn_files.steering(), "facts": ["A fact."]}
    value["tasks"][0]["entry"] = "01-content"
    steering(made, value)
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    command = call(made, "start", rn_files.COMMAND_ID)
    code, _, err = call(made, "start", rn_files.GUIDE_ID)
    assert (command[0], code, "task 002 waits, as a fact waits" in err) == (0, 1, True)
    asks(made, "")
    assert call(made, "start", rn_files.GUIDE_ID)[0] == 0


def test_a_plan_is_taken_into_the_steering(made: WorkPlace) -> None:
    """Given the walkthrough's steering and a planner started with a fact.
    When the planner ends on a plan that keeps the guide and adds a task.
    Then the steering holds the plan's tasks and what ends the work and no fact, and the plan's
    folder is gone."""
    steering(made, rn_files.steering())
    asks(made, "A fact.")
    write_files(os.path.dirname(made.plan), {"apart.md": "001: nothing can start now.\n"})
    new = {**NAMED, "task": "Print.", "kind": "code", "stage": "construction", "needs": []}
    assert planned(made, rn_files.tasks()[1], new) == (0, "", "")
    want: dict[str, Any] = {**rn_files.steering((rn_files.GUIDE_ID,)), "end": rn_files.END}
    want["tasks"].append({"id": "003", **new, "next": "generator"})
    assert (held(made), os.path.exists(os.path.dirname(made.plan))) == (want, False)


def test_a_plan_of_no_task_is_taken_once_the_flow_has_ended(made: WorkPlace) -> None:
    """Given a steering whose flow ended while its planner ran.
    When the planner ends on a plan of no task.
    Then it's taken."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    assert planned(made) == (0, "", "")
    assert held(made)["end"] == rn_files.END


@pytest.mark.parametrize("said", ["", "done", "missing", "another-file"])
def test_a_planner_whose_reply_names_no_plan_keeps_going(made: WorkPlace, said: str) -> None:
    """Given the walkthrough's steering.
    When the planner ends with no words, with no path last, or naming last a plan that isn't
    there or another file.
    Then it gives 2 saying to end the reply with plan.json's path, and changes nothing."""
    steering(made, rn_files.steering())
    reply = {"": "", "done": "done", "missing": made.plan, "another-file": made.steering}[said]
    given = {"agent_type": "rn:planner", "last_assistant_message": reply}
    code, _, err = role_main(["ended"], json.dumps(given), rn_files.RN)
    assert (code, "absolute path of the plan.json" in err, unchanged(made)) == (2, True, True)


def architect_start(work: WorkPlace, *facts: str) -> str:
    lines = [("Worktree", work.worktree), ("Steering", work.steering), ("Closed", work.closed)]
    lines += [*[("Fact", each) for each in facts], ("Design", work.design)]
    return "architect\n" + "".join(f"{name}: {value}\n" for name, value in lines)


def redesigns(work: WorkPlace, words: str, *broken: str) -> tuple[int, str, str]:
    return call(work, "design", *broken, words=words)


def designing(design: dict[str, Any], *broken: str) -> dict[str, Any]:
    """design.json as the architect writes it, naming the tasks that no longer hold."""
    return {"design": design, "broken": list(broken)}


def architect_ends(work: WorkPlace, value: Any) -> tuple[int, str, str]:
    """The architect writes its design and ends by its path."""
    rn_files.write_json(work.design, value)
    given = {"agent_type": "rn:architect", "last_assistant_message": work.design}
    return role_main(["ended"], json.dumps(given), rn_files.RN)


REDESIGNED = {**rn_files.SETTLED, "direction": "One command prints every page of an invoice."}
DESIGNED = "the architect settled the design, in the steering's `design`"
NEW = {**NAMED, "task": "Print.", "kind": "code", "stage": "construction", "needs": []}


def test_a_changed_purpose_makes_the_design_due_and_no_plan(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its design settled, and an aim that gives a purpose.
    When it's given to `steering aim`.
    Then the design is due and no plan, both tasks, not under way, wait for the plan, and the
    change waits for the architect."""
    steering(made, rn_files.steering())
    aim = {**rn_files.aim(), "purpose": rn_files.PURPOSE}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    waits = ["waits\t001\tthe plan", "waits\t002\tthe plan"]
    assert (code, out.split("\n")[:3]) == (0, ["design", *waits])
    assert held(made)["redesign"] == {"facts": ["an aim changed the purpose"]}
    assert "facts" not in held(made)


OUT = "the architect designs the whole again, so what stands on this waits for the design: "


def test_the_architect_is_started_with_each_fact_and_again_after_a_stop(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose.
    When an architect is started with a fact over two lines, then, once `steering stop` says that a
    stop cut it off, again with nothing on stdin.
    Then each architect's start gives the fact on one line, then what's due, the design's folder is
    there, and the steering holds the fact as asked."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    first = redesigns(made, "Print\nin yen.\n")
    call(made, "stop")
    answers = (first, redesigns(made, ""))
    due = due_of(make("001", "code"), GUIDE_DUE)
    want = (0, f"{architect_start(made, 'Print in yen.')}\n{due}", "")
    assert answers == (want, want)
    assert os.path.isdir(os.path.dirname(made.design))
    assert held(made)["redesign"] == {"asked": ["Print\nin yen."]}


def test_the_first_design_of_a_work_with_no_task_is_asked_with_no_fact(made: WorkPlace) -> None:
    """Given a work at its inception with a purpose, no design, and no task.
    When an architect is started with nothing on stdin.
    Then it's started with the fact that the work has no design yet."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    value = {**rn_files.flowing([], flow), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    code, out, _ = redesigns(made, "")
    start = architect_start(made, "the work has no design yet")
    assert (code, out.startswith(start)) == (0, True)


def test_an_older_rns_tasks_with_a_purpose_and_no_design_ask_for_one(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose and no design, as an older rn planned it.
    When `steering due` runs, then an architect is started with nothing on stdin.
    Then the design is due and both tasks wait, with the steering as it was, and the architect is
    started with the fact that the work has no design yet."""
    value = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    out = call(made, "due")[1]
    waits = ["waits\t001\tthe plan", "waits\t002\tthe plan"]
    assert (out.split("\n")[:3], unchanged(made)) == (["design", *waits], True)
    start = architect_start(made, "the work has no design yet")
    assert redesigns(made, "")[1].startswith(start)


@pytest.mark.parametrize(
    ("fields", "words", "broken", "says"),
    [
        ({"purpose": rn_files.PURPOSE}, "A fact.", ("009",), "no task left has the id 009"),
        ({"purpose": rn_files.PURPOSE}, " ", (), "no fact waits for a design"),
    ],
    ids=["unknown-id", "no-fact"],
)
def test_an_architect_that_can_not_be_started_is_refused_and_changes_nothing(
    made: WorkPlace, fields: dict[str, Any], words: str, broken: tuple[str, ...], says: str
) -> None:
    """Given the walkthrough's steering, and an id that no task left has, or no fact while the
    design is settled.
    When an architect is started.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, {**rn_files.steering(), **fields})
    code, _, err = redesigns(made, words, *broken)
    assert (code, says in err, unchanged(made)) == (1, True, True)


def test_a_new_thing_while_a_design_is_out_waits_for_the_next_architect(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose, and an architect started with a fact, its
    design still out.
    When another fact is given twice, and the architect ends on its design.
    Then the second fact waits once and starts none as it's given, and after the design it waits
    for the next architect, while the first goes on to the planner with the design's own."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    tasks_due = [make("001", "code"), GUIDE_DUE]
    due = (0, due_of(*tasks_due), "")
    assert [redesigns(made, "Add a second page.") for _ in range(2)] == [due, due]
    assert architect_ends(made, designing(REDESIGNED)) == (0, "", "")
    now = held(made)
    assert (now["design"], now["redesign"], now["facts"]) == (
        REDESIGNED,
        {"facts": ["Add a second page."]},
        ["Print in yen.", DESIGNED],
    )
    assert not os.path.exists(os.path.dirname(made.design))
    assert call(made, "due")[1].startswith("design\n")


def test_a_broken_task_waits_while_each_other_goes_on(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose.
    When an architect is started with a fact that breaks what the command stands on, then each
    task's next role is started.
    Then the command waits for the design and is refused, and the guide's starts."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    code, out, _ = redesigns(made, "Print in yen.", rn_files.COMMAND_ID)
    waits = "waits\t001\tthe design, then its plan\n"
    due = due_of(GUIDE_DUE, waits)
    assert (code, out) == (0, f"{architect_start(made, 'Print in yen.')}\n{due}")
    refused, _, err = call(made, "start", rn_files.COMMAND_ID)
    assert (refused, "task 001 waits for the design" in err) == (1, True)
    assert call(made, "start", rn_files.GUIDE_ID)[0] == 0


def test_the_plan_made_along_the_new_design_frees_what_waited(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose, a planner started with a fact, its plan
    still out, and an architect started with a fact that breaks the command.
    When the planner ends on a plan that adds a task, then the architect on its design, and then a
    planner is started and ends on the same tasks.
    Then the command and the new task wait after the first plan, and none after the second."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    asks(made, "A fact.")
    redesigns(made, "Print in yen.", rn_files.COMMAND_ID)
    planned(made, *rn_files.tasks(), NEW)
    assert held(made)["redesign"]["broken"] == ["001", "003"]
    architect_ends(made, designing(REDESIGNED))
    asks(made, "")
    planned(made, *rn_files.tasks(), {"id": "003", **NEW})
    assert "redesign" not in held(made)


@pytest.mark.parametrize(
    ("value", "says"),
    [({}, "design.schema.json"), (None, "absolute path of the design.json")],
    ids=["schema", "no-design"],
)
def test_an_architect_whose_design_can_not_be_taken_keeps_going(
    made: WorkPlace, value: Any, says: str
) -> None:
    """Given the walkthrough's steering, and a design that leaves its schema or none written.
    When the architect ends, naming its design.
    Then it gives 2 saying why, and changes nothing in the steering."""
    steering(made, rn_files.steering())
    if value is not None:
        rn_files.write_json(made.design, value)
    given = {"agent_type": "rn:architect", "last_assistant_message": made.design}
    code, _, err = role_main(["ended"], json.dumps(given), rn_files.RN)
    assert (code, says in err, held(made)) == (2, True, rn_files.steering())


def test_a_settled_design_with_nothing_else_waiting_makes_the_plan_due(made: WorkPlace) -> None:
    """Given a work at its inception with a purpose, no design, and no task, its architect
    started.
    When the architect ends on its design.
    Then the steering holds the design with nothing left to wait for it, and the plan is due."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    value = {**rn_files.flowing([], flow), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    redesigns(made, "")
    assert architect_ends(made, designing(rn_files.SETTLED)) == (0, "", "")
    now = held(made)
    assert (now["design"], "redesign" in now) == (rn_files.SETTLED, False)
    assert call(made, "due")[1].startswith("plan\n")


def test_a_plan_made_before_a_design_leaves_its_new_tasks_waiting_once_the_design_is_in(
    made: WorkPlace,
) -> None:
    """Given a planner that was started along one design, and an architect who then settles another.
    When its plan, which adds a task, is taken.
    Then the new task waits for the plan made along the design."""
    value = {
        **rn_files.steering((rn_files.COMMAND_ID,)),
        "asked": [DESIGNED],
        "redesign": {"asked": ["Print in yen."]},
        "running": [{"part": "planner"}, {"part": "architect"}],
    }
    steering(made, value)
    assert architect_ends(made, {"design": REDESIGNED, "broken": []}) == (0, "", "")
    assert planned(made, *rn_files.tasks((rn_files.COMMAND_ID,)), rn_files.TASKS[1])[0] == 0
    assert held(made)["redesign"] == {"broken": [rn_files.GUIDE_ID]}


def test_a_task_named_while_a_design_is_out_starts_no_second_architect(made: WorkPlace) -> None:
    """Given an architect at work.
    When a task that stands on what broke is named with no new fact.
    Then the task waits, and no architect is printed."""
    out = {"redesign": {"asked": ["A fact."]}, "running": [{"part": "architect"}]}
    steering(made, {**rn_files.steering(), **out})
    code, said, _ = call(made, "design", rn_files.GUIDE_ID)
    assert (code, "architect" in said) == (0, False)
    assert held(made)["redesign"] == {"asked": ["A fact."], "broken": [rn_files.GUIDE_ID]}


def test_an_architect_started_again_is_given_what_came_since(made: WorkPlace) -> None:
    """Given an architect started with a fact, and another fact given while it was out.
    When, once `steering done` says that it ended with no design, an architect is started with
    nothing on stdin.
    Then it's started with both facts, and none is left for another."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    redesigns(made, "Add a second page.")
    call(made, "done", "architect")
    start = architect_start(made, "Print in yen.", "Add a second page.")
    assert redesigns(made, "")[1].startswith(start)
    assert held(made)["redesign"] == {"asked": ["Print in yen.", "Add a second page."]}


def test_a_planner_started_while_a_design_is_out_is_told_what_waits_for_it(
    made: WorkPlace,
) -> None:
    """Given a design settled before, and an architect started with a fact, its design still out.
    When a planner is started with a fact, again with nothing on stdin once
    `steering done` says that it failed, and it ends
    on a plan that adds a task.
    Then each start gives the fact and what the architect designs, and the new task doesn't
    wait."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    start = planner_start(made, "A fact.", f"{OUT}Print in yen.")
    assert asks(made, "A fact.")[1].startswith(start)
    call(made, "done", "planner")
    assert asks(made, "")[1].startswith(start)
    planned(made, *rn_files.tasks(), NEW)
    assert held(made)["redesign"] == {"asked": ["Print in yen."]}


def test_the_tasks_that_the_architect_names_wait_beside_the_orchestrators(
    made: WorkPlace,
) -> None:
    """Given an architect started with a fact that breaks the command.
    When it ends on a design that names the guide as broken, and a task that has closed.
    Then both tasks left wait for the plan made along the design, and the closed one is passed
    over."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.", rn_files.COMMAND_ID)
    assert architect_ends(made, designing(REDESIGNED, rn_files.GUIDE_ID, "009")) == (0, "", "")
    assert held(made)["redesign"] == {"broken": [rn_files.COMMAND_ID, rn_files.GUIDE_ID]}


def test_an_older_works_inspection_is_planned_with_no_design(made: WorkPlace) -> None:
    """Given a work of an older rn in its inspection, with a purpose and no design.
    When a planner is started with a finding.
    Then it's started, and no design is asked for."""
    value = {
        **rn_files.flowing([], rn_files.standing_at("inspection")),
        "purpose": rn_files.PURPOSE,
    }
    del value["design"]
    steering(made, value)
    code, out, _ = asks(made, "The total is off.")
    assert (code, out.startswith(planner_start(made, "The total is off."))) == (0, True)
    assert "design\n" not in out
    assert "redesign" not in held(made)


def test_a_plan_made_before_a_design_was_asked_for_leaves_its_new_tasks_waiting(
    made: WorkPlace,
) -> None:
    """Given a planner that is out, and then a new thing for the architect in the words that the
    planner was given.
    When its plan, which adds a task, is taken.
    Then the new task waits for the design."""
    held_now = {**rn_files.steering((rn_files.COMMAND_ID,)), "purpose": rn_files.PURPOSE}
    out = {"asked": ["Print in yen."], "running": [{"part": "planner"}]}
    steering(made, {**held_now, **out})
    assert call(made, "design", words="Print in yen.")[0] == 0
    assert planned(made, *rn_files.tasks((rn_files.COMMAND_ID,)), rn_files.TASKS[1])[0] == 0
    waits = {"asked": ["Print in yen."], "broken": [rn_files.GUIDE_ID]}
    assert held(made)["redesign"] == waits


def test_a_flow_that_left_the_architecture_out_takes_it_once_an_architect_starts(
    made: WorkPlace,
) -> None:
    """Given an older rn's work in the construction, whose flow has no architecture stage.
    When an architect is asked for.
    Then the flow takes the stage, and the work stands where it stood."""
    held_now = {**rn_files.steering((rn_files.COMMAND_ID,)), "purpose": rn_files.PURPOSE}
    steering(made, held_now)
    assert call(made, "design", words="Print in yen.")[0] == 0
    flow = held(made)["flow"]
    stages = ["inception", "architecture", "construction", "inspection"]
    assert ([each["stage"] for each in flow["stages"]], flow["at"]) == (stages, "construction")


def aside(work: WorkPlace, part: str, words: str = "") -> tuple[int, str, str]:
    return call(work, "aside", part, words=words)


def runs(work: WorkPlace) -> list[str]:
    return [each["part"] for each in held(work).get("running", [])]


def test_a_task_that_runs_is_not_due_and_not_started_again(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its command's generator started.
    When what's due is asked, and the command is started again.
    Then the guide alone is due, and the second start is refused, saying to say first that the role
    ended."""
    at(made)
    call(made, "start", rn_files.COMMAND_ID)
    assert call(made, "due") == (0, GUIDE_DUE, "")
    code, _, err = call(made, "start", rn_files.COMMAND_ID)
    assert (code, "task 001 runs already" in err) == (1, True)


def test_a_part_that_is_no_task_runs_until_it_is_said_done(made: WorkPlace) -> None:
    """Given a work in its inspection with no task left.
    When the try of the whole and a search, with its name and what it's for, are put aside, the
    try twice, then each is said done.
    Then the second try is refused, the inspection isn't due while the try runs, and it's due
    again after."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    assert aside(made, "uat") == (0, "", "")
    assert aside(made, "search", "調査：作り直さないため\n") == (0, "", "")
    code, _, err = aside(made, "uat")
    assert (code, "uat runs already" in err) == (1, True)
    search = {"part": "search", "name": "調査", "for": "作り直さないため"}
    assert held(made)["running"] == [{"part": "uat"}, search]
    assert call(made, "due") == (0, "", "")
    assert call(made, "done", "uat") == (0, "inspect\n", "")
    assert call(made, "done", "search") == (0, "inspect\n", "")
    assert "running" not in held(made)


@pytest.mark.parametrize(
    ("argv", "words", "says"),
    [
        (("aside", "001"), "調査: 作り直さないため", "is a task's id"),
        (("aside", "search"), "調査", "the user would see nothing"),
        (("done", "uat"), "", "no part 'uat' runs; name one that does: none"),
    ],
    ids=["a-task", "no-purpose-of-it", "not-running"],
)
def test_a_part_that_can_not_run_or_end_is_refused_and_changes_nothing(
    made: WorkPlace, argv: tuple[str, str], words: str, says: str
) -> None:
    """Given the walkthrough's steering with nothing running.
    When a task's id is put aside, or a part with no words for what it's for, or a part that
    doesn't run is said done.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = call(made, *argv, words=words)
    assert (code, says in err, unchanged(made)) == (1, True, True)


@pytest.mark.parametrize("words", ["", "Add a second page."], ids=["no-words", "a-fact"])
def test_no_second_planner_or_architect_starts_while_one_runs(made: WorkPlace, words: str) -> None:
    """Given the walkthrough's steering with a purpose, its planner and its architect started.
    When each is asked for again, with nothing on stdin or a fact.
    Then neither prints a start, and each still runs once."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    asks(made, "A fact.")
    redesigns(made, "Print in yen.")
    said = [redesigns(made, words)[1], asks(made, words)[1]]
    assert not any(each.startswith(("architect\n", "planner\n")) for each in said)
    assert runs(made) == ["planner", "architect"]


def test_each_role_that_ends_runs_no_longer(made: WorkPlace) -> None:
    """Given a work whose command's generator, guide's generator, planner, and architect run.
    When the command's generator ends, the architect ends on its design, and the planner ends on a
    plan that leaves the guide out.
    Then nothing runs."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    call(made, "start", rn_files.COMMAND_ID)
    call(made, "start", rn_files.GUIDE_ID)
    asks(made, "A fact.")
    redesigns(made, "Print in yen.")
    result = os.path.join(rounds_of(made), "01-content", "generator.json")
    rn_files.write_json(result, MADE)
    given = {"agent_type": "rn:generator", "last_assistant_message": result}
    assert role_main(["ended"], json.dumps(given), rn_files.RN)[0] == 0
    assert runs(made) == ["002", "planner", "architect"]
    assert architect_ends(made, designing(REDESIGNED)) == (0, "", "")
    assert planned(made, rn_files.tasks()[0]) == (0, "", "")
    assert runs(made) == []


def test_a_language_with_no_words_is_refused_and_one_with_them_keeps_them_till_it_changes(
    made: WorkPlace,
) -> None:
    """Given a work with no steering.
    When the first aim gives a language that rn has no words for, then that language with its
    words, then a later aim gives Japanese.
    Then the first is refused, the second's words are held, and the last drops them."""
    unknown = {"decisions": [], "flow": rn_files.told_flow(language="fr")}
    code, _, err = call(made, "aim", words=json.dumps(unknown))
    assert (code, "no words for the language 'fr'" in err) == (1, True)
    given = view_words.KNOWN["en"]
    unknown["flow"]["words"] = given
    assert call(made, "aim", words=json.dumps(unknown))[0] == 0
    assert held(made)["flow"]["words"] == given
    japanese = {"decisions": [], "flow": rn_files.told_flow()}
    assert call(made, "aim", words=json.dumps(japanese))[0] == 0
    flow = held(made)["flow"]
    assert (flow["language"], "words" in flow) == ("ja", False)


def test_a_search_that_a_stop_cut_off_is_due_until_it_starts_again(made: WorkPlace) -> None:
    """Given a work in its inspection, whose try of the whole and a search run.
    When the work stops, and the search is then started again.
    Then the stop leaves both due, and the search's start leaves the inspection due alone."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    aside(made, "uat")
    aside(made, "search", "調査: 作り直さないため")
    assert call(made, "stop") == (0, "inspect\nagain\tsearch\t調査\n", "")
    aside(made, "search", "調査: 作り直さないため")
    assert call(made, "due") == (0, "inspect\n", "")


def test_a_request_waits_for_the_architect_until_the_purpose_is_confirmed(made: WorkPlace) -> None:
    """Given a work with no purpose yet.
    When the request is given for the architect.
    Then it's kept, and no architect starts or is due."""
    value = rn_files.steering()
    value.pop("purpose", None)
    steering(made, value)
    code, out, err = redesigns(made, "Print in yen.")
    assert (code, "architect" in out, "design" in out.split("\n"), err) == (0, False, False, "")
    assert held(made)["redesign"] == {"facts": ["Print in yen."]}
