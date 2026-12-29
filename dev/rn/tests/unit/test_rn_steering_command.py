from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace, temporary
from repo_files import git, write_files
from repository.todo import MARK
from role.command import main as role_main
from steering import words as view_words
from steering.closed import held as held_closed
from steering.command import AGREED, FOUND, LEARNED, MERGE_ASKED, THEIRS_GONE, TO_KNOW, USAGE, main

FOLDER = f".rn/{rn_files.NAME}"
NAMED = {"name": "2ページ目", "for": "長い明細も印刷できるようにするため"}
RESTS_ON = ["The total has two decimals.", "The invoice fits one page."]


def steering(work: WorkPlace, value: Any) -> None:
    rn_files.write_json(work.steering, value)
    git(work.worktree, "add", "-A")
    git(work.worktree, "commit", "-q", "-m", "steering")


def call(work: WorkPlace, *argv: str, words: str = "") -> tuple[int, str, str]:
    given = [*argv[:1], FOLDER, *argv[1:]]
    return main(given, work.worktree, rn_files.RN, lambda: words, run)


def unchanged(work: WorkPlace) -> bool:
    return git(work.worktree, "status", "--porcelain") == ""


def decomposer_ends(work: WorkPlace, value: Any) -> tuple[int, str, str]:
    rn_files.write_json(work.plan, value)
    given = {"agent_type": "rn:decomposer", "last_assistant_message": work.plan}
    return role_main(["ended"], json.dumps(given), rn_files.RN)


def planned(work: WorkPlace, *tasks: dict[str, Any]) -> tuple[int, str, str]:
    return decomposer_ends(work, rn_files.plan(list(tasks)))


def due_of(*lines: str) -> str:
    return "".join(lines)


def test_the_first_aim_makes_the_steering_at_the_inception_and_commits_nothing(
    made: WorkPlace,
) -> None:
    """Given the work with no steering, and the aim that the inception gives as it starts, with its
    flow's language.
    When it's given to `steering aim`.
    Then the steering holds the inception's flow alone, standing in it, with this rn's version, not
    committed, as the orchestrator commits, the agreement is due, and no task is closed."""
    before = git(made.worktree, "rev-parse", "HEAD")
    aim = {"decisions": [], "flow": rn_files.told_flow(language="en")}
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", "en")
    assert call(made, "aim", words=json.dumps(aim)) == (0, AGREE, "")
    assert git(made.worktree, "rev-parse", "HEAD") == before
    want = {**rn_files.flowing([], flow, with_ost=False), "decisions": []}
    del want["design"]
    assert (rn_files.held_steering(made), os.path.exists(made.closed)) == (want, False)


def test_an_aim_keeps_the_tasks_and_the_flow(made: WorkPlace) -> None:
    """Given a steering in the construction with a task left there, and an aim with a decision and
    no flow.
    When it's given to `steering aim`.
    Then the steering holds the task and the flow as they stood, with the aim's decision, and the
    task is due to start."""
    steering(made, rn_files.steering((rn_files.COMMAND_ID,)))
    aim = {**rn_files.aim(), "decisions": ["Print in yen."]}
    want: dict[str, Any] = {**rn_files.steering((rn_files.COMMAND_ID,)), **aim}
    answer = call(made, "aim", words=json.dumps(aim))
    assert (answer, rn_files.held_steering(made)) == (
        (0, COMMAND_DUE, ""),
        want,
    )


def test_an_aim_that_gives_tasks_is_refused_and_changes_nothing(made: WorkPlace) -> None:
    """Given the walkthrough's steering, and an aim that gives its tasks.
    When it's given to `steering aim`.
    Then it gives 1 saying that the decomposer alone plans them, and changes nothing."""
    steering(made, rn_files.steering())
    aim = {**rn_files.aim(), "tasks": rn_files.tasks()}
    code, _, err = call(made, "aim", words=json.dumps(aim))
    assert (code, "which the decomposer alone plans" in err, unchanged(made)) == (1, True, True)


def test_a_task_the_plan_leaves_out_is_canceled_into_the_closed_tasks(made: WorkPlace) -> None:
    """Given a steering holding the command and the guide, and closed.json holding a task 003.
    When a plan that keeps the guide alone and adds a task is taken.
    Then the steering holds the guide and the new task 004, and closed.json holds 003, then the
    command, canceled."""
    steering(made, rn_files.steering())
    earlier = {**rn_files.tasks()[1], "id": "003", "closed": "completed"}
    rn_files.write_json(made.closed, {"tasks": [earlier]})
    new = {**NAMED, "task": "Print.", "kind": "code", "phase": "construction", "needs": []}
    code, _, _ = planned(made, *rn_files.tasks((rn_files.GUIDE_ID,)), new)
    assert [each["id"] for each in rn_files.held_steering(made)["tasks"]] == [
        rn_files.GUIDE_ID,
        "004",
    ]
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
    assert (code, rn_files.held_steering(made)) == (0, {**rn_files.steering(), **changed})
    with open(made.closed, encoding="utf-8") as f:
        assert json.load(f) == {"tasks": [earlier], "opportunities": over}


def test_an_aim_of_decisions_alone_leaves_the_tree_and_the_purpose(made: WorkPlace) -> None:
    """Given the walkthrough's steering, which holds a tree.
    When an aim that gives its decisions with one more, and nothing else, is taken.
    Then the steering holds that decision, all else stays as it was, and no plan is called for."""
    steering(made, rn_files.steering())
    decisions = [*rn_files.steering()["decisions"], "The user's: the PDF is for A4 alone."]
    assert call(made, "aim", words=json.dumps({"decisions": decisions}))[0] == 0
    assert rn_files.held_steering(made) == {**rn_files.steering(), "decisions": decisions}


def test_a_task_the_plan_says_is_completed_closes_into_the_closed_tasks(made: WorkPlace) -> None:
    """Given a steering whose command waits on the orchestrator's weighing of 01-content.
    When a plan that keeps both tasks and says the command is completed is taken.
    Then closed.json holds the command, completed, and the command's Rounds are gone, as no role
    starts for it."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": rn_files.MADE, "evaluator": rn_files.MORE})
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
        ("evaluator", "01-content", {"generator": rn_files.MADE}, "evaluator"),
        ("fixer", "01-fix", {}, "fixer"),
        ("orchestrator", "01-content", {"generator": rn_files.POINT}, "generator"),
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
    round_holding(made, {"generator": rn_files.MADE})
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
    round_holding(made, {"generator": rn_files.MADE, "evaluator": rn_files.MORE})
    assert planned(made, {**rn_files.tasks()[0], **told}, rn_files.tasks()[1]) == (0, "", "")
    assert command_of(made) == {**rn_files.tasks()[0], "evaluated": 1, **kept}


def test_a_plan_that_completes_a_task_with_no_result_keeps_the_decomposer_going(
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
    assert rn_files.held_steering(made) == rn_files.steering((rn_files.GUIDE_ID,))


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
        (rn_files.plan([{**rn_files.TASKS[0], "phase": "architecture"}]), "doesn't take"),
    ],
    ids=["schema", "past-the-limit", "no-id", "no-phase"],
)
def test_a_plan_that_can_not_be_taken_keeps_the_decomposer_going_and_changes_nothing(
    made: WorkPlace, value: Any, says: str
) -> None:
    """Given a steering whose command has had its evaluated Rounds, and a plan that leaves its
    schema, makes the command again, names an id that no task left has, or a phase that the flow
    doesn't take.
    When the decomposer ends on it.
    Then it gives 2 saying why, and changes nothing in the steering."""
    at(made, next="orchestrator", entry="02-content", evaluated=2)
    before = rn_files.held_steering(made)
    code, _, err = decomposer_ends(made, value)
    assert (code, says in err, rn_files.held_steering(made)) == (2, True, before)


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
    Then the command is due to start."""
    steering(made, rn_files.steering())
    assert call(made, "due") == (0, f"{COMMAND_DUE}{GUIDE_DUE}", "")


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
        ("start", FOLDER),
        ("mark", FOLDER),
        ("mark", FOLDER, "handed"),
    ],
)
def test_arguments_of_another_form_give_the_usage(argv: Sequence[str]) -> None:
    """Given no subcommand, one that isn't steering's, too few arguments, or a mark of an older rn.
    When steering runs.
    Then it gives 2 with the usage."""
    assert main(argv, "/", rn_files.RN, str, run) == (2, "", USAGE)


def task_line(key: str, name: str, role: str = "generator") -> str:
    return f"start\t{key}\t{role}\t{name}\n"


COMMAND_DUE = task_line(rn_files.COMMAND_ID, rn_files.TASKS[0]["name"])
GUIDE_DUE = task_line(rn_files.GUIDE_ID, rn_files.TASKS[1]["name"])
AGREE = "agree\tthe purpose, the intent, or the way with the user\n"
INSPECT = "start\tinspector\nstart\tacceptance-tester\n"
MERGE = f"{MERGE_ASKED}merge\tpropose it to the user\n"
SIGN = f"{MERGE_ASKED}merge\t`steering mark <work> signed`, then propose it to the user\n"


def rounds_of(work: WorkPlace) -> str:
    return os.path.join(work.tasks, rn_files.COMMAND_ID)


def at(work: WorkPlace, **fields: Any) -> None:
    value = rn_files.steering()
    value["tasks"][0].update(fields)
    steering(work, value)


def command_of(work: WorkPlace) -> Any:
    return rn_files.held_steering(work)["tasks"][0]


def practice_of(kind: str) -> str:
    return os.path.join(rn_files.PRACTICES, kind)


def given(made: WorkPlace, role: str, *things: tuple[str, str]) -> str:
    work = [("Work", made.folder)] if role == "evaluator" else []
    what_for = [] if role == "evaluator" else [("For", rn_files.TASKS[0]["for"])]
    task = ("Task", rn_files.TASKS[0]["task"])
    place = [("Worktree", made.worktree), ("Scratch", scratch_of(made, rn_files.COMMAND_ID))]
    return text_of([*work, *place, task, *what_for, *things])


def scratch_of(work: WorkPlace, part: str) -> str:
    folder = os.path.join(temporary(work, "rn"), part)
    return f"{folder} (all that you make outside `Worktree` goes in here, and rn removes it)"


def text_of(lines: Sequence[tuple[str, str]]) -> str:
    return "".join(f"{name}: {value}\n" for name, value in lines)


PRINCIPLES = os.path.join(rn_files.RN, "domain", "references", "principles.md")
BY_PRINCIPLES = f"Read {PRINCIPLES} whole, as you judge each thing by it"


def line_of(role: str, folder: str) -> str:
    path = os.path.join(folder, "given.md")
    return f"rn:{role}\tsonnet\t{BY_PRINCIPLES}, then {path}: it holds what you get.\n"


def left_in(folder: str) -> str:
    with open(os.path.join(folder, "given.md"), encoding="utf-8") as f:
        return f.read()


def starts(work: WorkPlace, role: str, folder: str, words: str = "") -> str:
    answer = call(work, "start", rn_files.COMMAND_ID, words=words)
    assert answer == (0, line_of(role, folder), "")
    return left_in(folder)


def kept(made: WorkPlace, place: str, folder: str) -> list[tuple[str, str]]:
    return [
        ("Steering", made.steering),
        ("Kind", "code"),
        (place, folder),
        ("Best practice", practice_of("code")),
    ]


def test_a_round_of_content_starts_in_a_new_folder_and_again_in_the_same(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its command not started.
    When its next role is started, then again once `steering stop` says that a stop cut it off.
    Then each gives its generator, 01-content, and the best practice of code, and the steering holds
    01-content as its entry, as an entry of the role's own sort still waits on the role that a stop
    cut off."""
    at(made)
    folder = os.path.join(rounds_of(made), "01-content")
    want = given(made, "generator", *kept(made, "Round", folder))
    first = starts(made, "generator", folder)
    assert call(made, "stop")[0] == 0
    assert (first, starts(made, "generator", folder)) == (want, want)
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
        line_of("generator", folder),
        "",
    )
    assert left_in(folder) == given(made, "generator", *kept(made, "Round", folder))


def test_a_round_made_again_starts_past_the_last(made: WorkPlace) -> None:
    """Given a command whose 01-content and 02-fix are made, and that the orchestrator has made
    again.
    When its next role is started.
    Then it's 03-content."""
    at(made, next="generator", evaluated=1)
    rn_files.write_json(
        os.path.join(rounds_of(made), "01-content", "generator.json"), rn_files.MADE
    )
    os.makedirs(os.path.join(rounds_of(made), "02-fix"))
    folder = os.path.join(rounds_of(made), "03-content")
    assert f"Round: {folder}\n" in starts(made, "generator", folder)


def test_the_evaluator_judges_its_round_by_the_conditions_alone(made: WorkPlace) -> None:
    """Given a command whose 01-content is made, its evaluator next.
    When its next role is started.
    Then it gives the evaluator, the work, 01-content, and judges-by.json there, holding the
    conditions of code, under its kind, the outcome, and the target solution with its
    assumptions."""
    at(made, next="evaluator", entry="01-content")
    folder = os.path.join(rounds_of(made), "01-content")
    os.makedirs(folder)
    judges = os.path.join(folder, "judges-by.json")
    want = given(made, "evaluator", ("Round", folder), ("Judges by", judges))
    assert starts(made, "evaluator", folder) == want
    solution = rn_files.ost()["opportunities"][0]["solutions"][0]
    with open(judges, encoding="utf-8") as f:
        assert json.load(f) == {
            "goals": {"code": rn_files.judged_by("code")},
            "outcome": rn_files.OUTCOME,
            "solution": rn_files.SOLUTION,
            "assumptions": solution["assumptions"],
        }


def test_a_weighing_is_the_orchestrators_and_starts_nothing(made: WorkPlace) -> None:
    """Given a command waiting on the orchestrator's weighing of 01-content.
    When the command is started.
    Then it gives 1 naming the folder of all the task's Rounds, as the orchestrator weighs each
    fact of them itself, and changes nothing."""
    at(made, next="orchestrator", entry="01-content")
    code, _, err = call(made, "start", rn_files.COMMAND_ID)
    says = f"task 001 is yours to weigh, by the Rounds in {rounds_of(made)}"
    assert (code, says in err, unchanged(made)) == (1, True, True)


def test_a_fix_starts_with_the_problem_in_its_words(made: WorkPlace) -> None:
    """Given a command that the orchestrator keeps to mend, its 01-content made.
    When its next role is started with the problem's words on stdin.
    Then it gives the fixer, 02-fix, and the best practice of code, with problem.md holding
    them."""
    at(made, next="fixer")
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    folder = os.path.join(rounds_of(made), "02-fix")
    want = given(made, "fixer", *kept(made, "Fix", folder))
    assert starts(made, "fixer", folder, "The total is off.") == want
    with open(os.path.join(folder, "problem.md"), encoding="utf-8") as f:
        assert f.read() == "The total is off.\n"


@pytest.mark.parametrize(
    ("role", "phase"),
    [
        ("generator", "construction"),
        ("fixer", "construction"),
        ("refactorer", "refactoring"),
    ],
)
def test_each_role_that_changes_a_deliverable_is_given_what_it_rests_on(
    made: WorkPlace, role: str, phase: str
) -> None:
    """Given a command that rests on two things, its generator, its fixer, or its refactorer
    next.
    When its next role is started.
    Then the role is given what the task is for, then each of the two, a line each, right after the
    task."""
    task = {**rn_files.TASKS[0], "phase": phase, "next": role, "rests_on": RESTS_ON}
    steering(made, rn_files.flowing([task], rn_files.standing_at(phase)))
    entry = {"generator": "01-content", "fixer": "01-fix", "refactorer": "01-refactor"}[role]
    text = starts(made, role, os.path.join(rounds_of(made), entry), "The total is off.")
    rests_on = [("Rests on", each) for each in RESTS_ON]
    want = given(made, role, *rests_on, ("Steering", made.steering))
    assert text[: len(want)] == want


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
    assert starts(made, "evaluator", folder) == want
    with open(judges, encoding="utf-8") as f:
        assert set(json.load(f)) == {"goals", "outcome", "solution", "assumptions"}


@pytest.mark.parametrize(
    ("fields", "task", "words", "says"),
    [
        ({}, "009", "", "no task has the id"),
        ({"next": "fixer"}, rn_files.COMMAND_ID, " ", "the problem's words are empty"),
        ({"kind": "poster"}, rn_files.COMMAND_ID, "", "no best practice of the kind 'poster'"),
    ],
    ids=["unnamed", "no-words", "no-practice"],
)
def test_a_start_that_can_not_be_is_refused(
    made: WorkPlace, fields: dict[str, Any], task: str, words: str, says: str
) -> None:
    """Given an id that no task has, mended with no words, or of a kind rn has no best
    practice of.
    When its next role is started.
    Then it gives 1 saying why."""
    at(made, **fields)
    code, _, err = call(made, "start", task, words=words)
    assert (code, says in err) == (1, True)


STORY = "As an accountant, I want to print an invoice, so that I send it in time."


def test_a_storys_role_play_starts_at_its_evaluator_with_a_round_of_its_own(
    made: WorkPlace,
) -> None:
    """Given a task of the construction that makes nothing, its evaluator next, with no Round, and
    its needs met.
    When it's started.
    Then 01-content is made, the evaluator is given it, and the steering holds it as the task's
    entry."""
    at(made, next="evaluator", task=STORY, kind="general", needs=[])
    folder = os.path.join(rounds_of(made), "01-content")
    judges = os.path.join(folder, "judges-by.json")
    text = starts(made, "evaluator", folder)
    assert f"Round: {folder}\nJudges by: {judges}\n" in text
    with open(judges, encoding="utf-8") as f:
        assert set(json.load(f)["goals"]) == {"general"}
    assert rn_files.held_steering(made)["tasks"][0]["entry"] == "01-content"


def test_the_evaluator_of_a_mend_is_given_the_fix(made: WorkPlace) -> None:
    """Given a command whose evaluator is next in 01-fix, which holds problem.md.
    When it's started.
    Then the evaluator is given 01-fix as its Round, and judges-by.json of the command's kind."""
    at(made, next="evaluator", entry="01-fix")
    folder = os.path.join(rounds_of(made), "01-fix")
    write_files(folder, {"problem.md": "The total is off.\n"})
    judges = os.path.join(folder, "judges-by.json")
    assert f"Round: {folder}\nJudges by: {judges}\n" in starts(made, "evaluator", folder)
    with open(judges, encoding="utf-8") as f:
        assert set(json.load(f)["goals"]) == {"code"}


def test_the_start_that_tests_is_given_the_round_that_was_played(made: WorkPlace) -> None:
    """Given a command whose evaluator is next in 01-content, which holds a play with a
    hypothesis.
    When it's started.
    Then the evaluator is given 01-content again."""
    at(made, next="evaluator", entry="01-content")
    folder = os.path.join(rounds_of(made), "01-content")
    found = [{"hypothesis": "The total is cut off.", "if_served": "x", "pinpoint": "x"}]
    played = {"result": "played", "experience": ["I printed it."], "hypotheses": found}
    rn_files.write_json(os.path.join(folder, "play.json"), played)
    assert f"Round: {folder}\n" in starts(made, "evaluator", folder)


def test_an_evaluator_is_not_started_again_on_a_play_with_no_hypothesis(made: WorkPlace) -> None:
    """Given a command whose evaluator is next in 01-content, which holds a play with no
    hypothesis that the steering never took.
    When it's started.
    Then it gives 1 saying there's nothing to test."""
    at(made, next="evaluator", entry="01-content")
    played = {"result": "played", "experience": ["I printed it."], "hypotheses": []}
    rn_files.write_json(os.path.join(rounds_of(made), "01-content", "play.json"), played)
    code, printed, err = call(made, "start", rn_files.COMMAND_ID)
    assert (code, printed, "nothing to test" in err) == (1, "", True)


def test_a_task_weighed_back_to_the_evaluator_is_tried_in_a_new_round(made: WorkPlace) -> None:
    """Given a command that waits on the orchestrator's weighing of its 01-content's findings.
    When it's weighed to the evaluator, and started.
    Then the evaluator is given 02-content."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": rn_files.MADE, "evaluator": rn_files.MORE})
    assert call(made, "weigh", rn_files.COMMAND_ID, "evaluator")[0] == 0
    folder = os.path.join(rounds_of(made), "02-content")
    assert f"Round: {folder}\n" in starts(made, "evaluator", folder)


@pytest.mark.parametrize(
    ("trial", "code"), [(rn_files.MORE, 1), (rn_files.GOOD, 0)], ids=["still-there", "ended"]
)
def test_one_more_mend_is_refused_only_where_the_last_failed(
    made: WorkPlace, trial: dict[str, Any], code: int
) -> None:
    """Given a command whose mend left its problem, or ended it.
    When the orchestrator says one more mend.
    Then it's sent back to the design only where the mend failed."""
    at(made, next="orchestrator", entry="02-fix", evaluated=1)
    rn_files.write_json(os.path.join(rounds_of(made), "02-fix", "evaluator.json"), trial)
    said = call(made, "weigh", rn_files.COMMAND_ID, "fixer")
    assert (said[0], "`steering design`" in said[2]) == (code, code == 1)


def test_a_steering_of_another_version_in_this_rns_form_keeps_its_version_until_an_aim(
    made: WorkPlace,
) -> None:
    """Given a steering that an rn before 0.13.0 wrote, naming no version, in this rn's form.
    When `steering due` runs, then `steering aim` takes an aim.
    Then `due` is due to start and leaves the steering as it was, and the aim marks it with this
    rn's version, so that the version names the rn the work is caught up to, not only the form of
    its records."""
    value = rn_files.steering()
    del value["rn"]
    steering(made, value)
    now = rn_files.steering()["rn"]
    assert call(made, "due") == (0, f"{COMMAND_DUE}{GUIDE_DUE}", "")
    assert rn_files.held_steering(made) == value
    assert call(made, "aim", words=json.dumps(rn_files.aim()))[0] == 0
    assert rn_files.held_steering(made)["rn"] == now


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
    When `steering due` runs, then the command is started.
    Then the command is the orchestrator's to weigh, shown by its words, the guide waits, no plan
    is due, as the work has no purpose to design by, the start is refused, and the steering stays
    as it was."""
    value = rn_files.older()
    value["rn"] = "0.14.1"
    value["tasks"][0].update(next="weigh", entry="01-content")
    steering(made, value)
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    waits = f"waits\t{rn_files.GUIDE_ID}\tits needs aren't named yet\n"
    due = f"weigh\t001\t{rn_files.TASKS[0]['task']}\n{waits}"
    assert call(made, "due") == (0, due, "")
    code, _, err = call(made, "start", rn_files.COMMAND_ID)
    assert (code, "is yours to weigh" in err, unchanged(made)) == (1, True, True)


def test_a_work_whose_tasks_name_no_needs_is_planned_once(made: WorkPlace) -> None:
    """Given a steering of this rn's version number, its design settled, whose tasks name no needs,
    neither under way.
    When a decomposer is started with nothing on stdin, and its plan of those tasks is taken.
    Then it's started with a fact that says so, and after the plan no fact waits and each task is
    due to start."""
    steering(made, {**rn_files.older(), "design": rn_files.SETTLED})
    assert asks(made, "")[0] == 0
    assert "Fact: some tasks name no needs yet\n" in left_in(os.path.dirname(made.plan))
    assert planned(made, *rn_files.tasks()) == (0, "", "")
    assert "facts" not in rn_files.held_steering(made)
    assert call(made, "due")[1].startswith(f"{COMMAND_DUE}{GUIDE_DUE}")


def test_a_closed_task_that_an_older_rn_wrote_with_weigh_is_read(made: WorkPlace) -> None:
    """Given a steering of another version, and closed.json whose task closed with next weigh,
    as an older rn wrote it.
    When a plan that adds a task is taken.
    Then the new task takes the id past the closed one, and closed.json keeps it as it was."""
    steering(made, {**rn_files.steering(ids=()), "rn": "0.14.1"})
    earlier = {**rn_files.tasks()[0], "next": "weigh", "closed": "canceled"}
    rn_files.write_json(made.closed, {"tasks": [earlier]})
    code, _, _ = planned(made, rn_files.TASKS[0])
    assert (code, [each["id"] for each in rn_files.held_steering(made)["tasks"]]) == (0, ["002"])
    with open(made.closed, encoding="utf-8") as f:
        assert json.load(f) == {"tasks": [earlier]}


def test_a_phase_that_the_agreeing_aim_takes_is_not_skipped_before_its_plan(
    made: WorkPlace,
) -> None:
    """Given a work at its inception with a task of the construction planned, and the aim that
    the user agreed to, whose phases take the architecture before it.
    When it's given to `steering aim`, then a decomposer is started and its plan with the
    architecture's task is taken.
    Then the work stays at the inception until the plan, which is due first with what the aim
    changed, and stands in the architecture after it."""
    command = {**rn_files.TASKS[0], "next": "generator"}
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([command], opening, False))
    phases = [{"phase": "architecture"}, {"phase": "construction"}, {"phase": "inspection"}]
    aim = {**rn_files.aim(), "flow": rn_files.told_flow(phases)}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    assert (code, out.split("\n")[:3]) == (
        0,
        [AGREED.rstrip("\n"), "start\tdecomposer", "waits\t001\tthe plan"],
    )
    assert rn_files.held_steering(made)["facts"] == ["an aim changed the tree, the flow's phases"]
    asks(made, "")
    assert planned(made, {"id": "001", **rn_files.TASKS[0]}, rn_files.SOFTWARE_DESIGN) == (
        0,
        "",
        "",
    )
    assert rn_files.held_steering(made)["flow"]["at"] == "architecture"


def test_an_aim_whose_phases_leave_out_a_planned_tasks_phase_is_taken(made: WorkPlace) -> None:
    """Given a work at its inception with a task of the refactoring planned and under way, and
    the aim that the user agreed to, whose phases leave the refactoring out.
    When it's given to `steering aim`, then the task's next role is started, before and after a
    decomposer is.
    Then the steering holds the aim's phases, the change waits as a fact, and the task waits for the
    plan each time."""
    task = {**rn_files.REFACTORING, "entry": "01-content", "next": "refactorer"}
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([task], opening, False))
    os.makedirs(os.path.join(rounds_of(made), "01-content"))
    names = ["architecture", "construction", "inspection"]
    phases = [{"phase": each} for each in names]
    aim = {**rn_files.aim(), "flow": rn_files.told_flow(phases)}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    assert (code, out.split("\n")[:3]) == (
        0,
        [AGREED.rstrip("\n"), "start\tdecomposer", "waits\t001\tthe plan"],
    )
    assert rn_files.held_steering(made)["facts"] == ["an aim changed the tree, the flow's phases"]
    assert [each["phase"] for each in rn_files.held_steering(made)["flow"]["phases"]] == [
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
    """Given a steering standing in the inspection, with its two parts over and no task left, and
    the work's guide still holding a `TODO(rn@ccpm):`.
    When the work is marked signed.
    Then it gives 1 naming the TODO's place, and changes nothing, as nothing reaches the user as
    whole while a part of it is missing."""
    todo_left(made)
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    inspected(made)
    before = rn_files.held_steering(made)
    code, _, err = call(made, "mark", "signed")
    named = f"marked `{MARK}`, at {rn_files.GUIDE}:3: {MARK} the rules." in err
    assert (code, named, rn_files.held_steering(made)) == (1, True, before)


def test_the_inspections_pass_ends_the_flow(made: WorkPlace) -> None:
    """Given a work in its inspection, both parts of which have ended, with no task left.
    When what's due is asked, then the work is marked signed.
    Then the merge is due with what its request takes, the pull request staying a draft among it, at
    first by way of the sign, and the flow has ended after."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    inspected(made)
    assert call(made, "due") == (0, SIGN, "")
    assert "stays a draft, as only they mark it ready" in SIGN
    assert call(made, "mark", "signed") == (0, MERGE, "")
    assert rn_files.held_steering(made)["flow"] == rn_files.standing_at(None)


@pytest.mark.parametrize("at", ["inspection", None])
def test_an_inspection_that_never_ended_holds_the_merge_back(
    made: WorkPlace, at: str | None
) -> None:
    """Given a work with no task left, in its inspection, or with a flow that an older rn ended.
    When its inspector and acceptance-tester start and are closed as failed, and what's due, the
    sign, and the message are asked.
    Then both are due again and no merge is, the sign is refused naming both, and the message counts
    them as left."""
    steering(made, rn_files.flowing([], rn_files.standing_at(at)))
    call(made, "start", "inspector", "acceptance-tester")
    call(made, "done", "inspector")
    assert call(made, "done", "acceptance-tester") == (0, INSPECT, "")
    code, _, err = call(made, "mark", "signed")
    both = "inspector: none has ended; acceptance-tester: none has ended" in err
    assert (code, both) == (1, True)
    assert call(made, "say")[1].endswith("**残り:** 2件\n")


def test_a_mend_after_the_merge_was_asked_is_read_before_it_is_asked_anew(
    made: WorkPlace,
) -> None:
    """Given a work whose inspection was signed, with the merge asked for.
    When the orchestrator makes a mend that the user asked for, commits it, and says it's done, and
    then the inspector starts and ends.
    Then no merge is due while the mend is made, the inspector alone is due after it and counted as
    left, reading only what came since, and the merge is due once more after its end."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    inspected(made)
    read = rn_files.held_steering(made)["inspected"]
    call(made, "mark", "signed")
    call(made, "make", "fix", "code", words="合計の直し: 円で出すため")
    assert call(made, "due") == (0, "", "")
    committed(made, {"src/total.py": "TOTAL = 1\n"})
    assert call(made, "done", "fix") == (0, f"{LEARNED}start\tinspector\n", "")
    assert call(made, "say")[1].endswith("**残り:** 1件\n")
    assert f"; Inspected before: {read}; " in call(made, "start", "inspector")[1]
    inspector_ends(made)
    assert call(made, "due") == (0, SIGN, "")
    assert call(made, "mark", "signed") == (0, MERGE, "")


def test_the_inspection_of_a_work_whose_closed_tasks_name_no_phase_starts(made: WorkPlace) -> None:
    """Given a work whose closed task an rn wrote before tasks had a phase.
    When the inspector and the acceptance-tester start.
    Then both do, with the best practice of what the task made."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    task = {"id": "001", "task": "Print one invoice.", "kind": "code", "closed": "completed"}
    rn_files.write_json(made.closed, {"tasks": [task]})
    code, out, _ = call(made, "start", "inspector", "acceptance-tester")
    assert (code, f"Best practice: {practice_of('code')}; " in out) == (0, True)


def test_a_new_target_after_the_flow_ended_opens_its_inception_in_its_place(
    made: WorkPlace,
) -> None:
    """Given a steering whose flow has ended, and the aim that opens a new target's inception, with
    the tree as held and the language alone.
    When it's given to `steering aim`.
    Then the steering's flow is the inception alone in the ended one's place, standing in it, and
    the agreement is due."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    aim = {
        "ost": rn_files.ost(),
        "decisions": [rn_files.DECISION],
        "flow": rn_files.told_flow(),
    }
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    due = f"start\tdecomposer\n{AGREE}"
    assert call(made, "aim", words=json.dumps(aim)) == (0, due, "")
    changed = {"facts": ["an aim changed the flow's phases"]}
    assert rn_files.held_steering(made) == {**rn_files.flowing([], opening), **changed}


def test_an_inspection_of_what_no_plan_divided_goes_on_to_the_merge(made: WorkPlace) -> None:
    """Given a designed work whose facts wait for a plan, and no task, as the orchestrator made it
    whole.
    When the inspector starts and fails, then both parts of the inspection end.
    Then the work stands in the inspection with no fact, as no plan would ever take it and the work
    would else stand still before its inspection, what the merge needs known is told at the start,
    and once both parts of the inspection ended it can be signed."""
    at = rn_files.standing_at("architecture")
    steering(made, {**rn_files.flowing([], at), "facts": ["A fact."]})
    assert "slowest of all" in call(made, "start", "inspector")[2]
    assert (
        "facts" in rn_files.held_steering(made),
        rn_files.held_steering(made)["flow"]["at"],
    ) == (False, "inspection")
    assert call(made, "done", "inspector") == (0, INSPECT, "")
    inspected(made)
    assert call(made, "mark", "signed")[0] == 0


def test_the_scratch_of_the_work_alone_is_gone_once_its_inspection_is_signed(
    made: WorkPlace, tmp_path: Any
) -> None:
    """Given a work in its inspection whose acceptance-tester left a copy in its scratch folder, and
    another repository's work of the same name with a file in its own.
    When the acceptance-tester is done and the inspection is signed.
    Then the copy is there until it's signed, and nothing of the work's scratch is after,
    while the other work's file stays."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "acceptance-tester")
    root = temporary(made, "rn")
    other = temporary(WorkPlace(str(tmp_path / "another"), made.name), "rn")
    write_files(other, {"001/kept.txt": "kept"})
    write_files(root, {"acceptance-tester/copy/a.txt": "x"})
    inspected(made)
    assert os.path.isfile(os.path.join(root, "acceptance-tester/copy/a.txt"))
    assert call(made, "mark", "signed")[0] == 0
    assert not os.path.exists(root)
    assert os.path.isfile(os.path.join(other, "001/kept.txt"))


LIBRARY = {"question": "Which library writes the PDF?", "recommended": "ReportLab, as it's one."}


def test_a_question_the_design_leaves_to_the_user_is_due_until_they_settle_it(
    made: WorkPlace,
) -> None:
    """Given an inspection whose design holds a question open, and a task that needs its answer.
    When what's due is asked, the inspection signed, and then the user's answer taken.
    Then the question is due first, as the user's answer is the slowest of all to come, nothing is
    signed before the answer, and after it the decisions hold the answer, the plan takes it as a
    fact, and no question is due."""
    need = {"what": LIBRARY["question"]}
    value = rn_files.steering()
    value["design"] = {**value["design"], "open": [LIBRARY]}
    value["tasks"][1]["needs"] = [need]
    steering(made, value)
    ask = f"ask\t1\t{LIBRARY['question']}\t{LIBRARY['recommended']}\n"
    assert call(made, "due")[1].startswith(ask)
    code, _, err = call(made, "mark", "signed")
    assert (code, LIBRARY["question"] in err) == (1, True)
    code, out, _ = call(made, "settle", "1", words="WeasyPrint.\n")
    decided = f"The user's, asked {LIBRARY['question']!r}: WeasyPrint."
    assert (code, "ask\t" in out, rn_files.held_steering(made)["decisions"][-1]) == (
        0,
        False,
        decided,
    )
    assert rn_files.held_steering(made)["facts"] == [decided]


def test_the_message_tells_how_many_decisions_wait_and_each_is_settled_by_its_number(
    made: WorkPlace,
) -> None:
    """Given a judgment that an older rn asked for and two questions that the design holds open.
    When the message asks the first, and then the third, by its number, is settled.
    Then the message tells that three wait, and the judgment and the first question are left, as
    what rn asked before this version comes first: the user has waited on it the longest."""
    other = {"question": "Which font?", "recommended": "The built-in one."}
    value = rn_files.steering()
    value["awaited"] = ["their judgment of the draft"]
    value["design"] = {**value["design"], "open": [LIBRARY, other]}
    steering(made, value)
    assert "全部で3件" in call(made, "say", words="下書きはこれでよいですか。")[1]
    assert call(made, "settle", "3", words="Noto.")[0] == 0
    left = rn_files.held_steering(made)
    assert (left["awaited"], left["design"]["open"]) == (value["awaited"], [LIBRARY])


def test_an_answer_that_no_task_waits_for_calls_for_no_plan(made: WorkPlace) -> None:
    """Given a design that holds a question open, which no task needs.
    When the user's answer is taken.
    Then the decisions hold it, and no plan is called for."""
    value = rn_files.steering()
    value["design"] = {**value["design"], "open": [LIBRARY]}
    steering(made, value)
    assert call(made, "settle", "1", words="ReportLab.")[0] == 0
    assert (
        "facts" in rn_files.held_steering(made),
        rn_files.held_steering(made)["design"]["open"],
    ) == (False, [])


@pytest.mark.parametrize(
    ("number", "words", "says"),
    [("2", "ReportLab.", "no question '2' is open"), ("1", " ", "the answer is empty")],
)
def test_an_answer_to_no_open_question_or_with_no_words_is_refused(
    made: WorkPlace, number: str, words: str, says: str
) -> None:
    """Given a design that holds one question open.
    When an answer is given to a second one, or with no words.
    Then it gives 1 and says why, and the steering stays as it was."""
    value = rn_files.steering()
    value["design"] = {**value["design"], "open": [LIBRARY]}
    steering(made, value)
    code, _, err = call(made, "settle", number, words=words)
    assert (code, says in err, rn_files.held_steering(made)) == (1, True, value)


def test_an_inspection_beside_a_task_leaves_what_waits_for_a_plan(made: WorkPlace) -> None:
    """Given a work with a task left and a fact that waits for a plan.
    When the inspector starts.
    Then the fact still waits."""
    steering(made, {**rn_files.steering(), "facts": ["A fact."]})
    assert call(made, "start", "inspector")[0] == 0
    assert rn_files.held_steering(made)["facts"] == ["A fact."]


def test_an_older_rns_work_in_the_users_hands_goes_on_along_its_course(made: WorkPlace) -> None:
    """Given a steering that an older rn wrote with no flow, its target in the user's hands and no
    task left.
    When `steering due` runs.
    Then the user's judgment is due first, with the inspector and the acceptance-tester beside it,
    as no phase waits on the user's word now, and the steering stays as it was."""
    steering(made, rn_files.older(ids=(), stage="trying"))
    code, out, _ = call(made, "due")
    asked = "ask\t1\ttheir judgment"
    assert (code, out.startswith(asked), out.endswith(INSPECT)) == (0, True, True)
    assert unchanged(made)


def test_a_work_that_waited_on_the_users_word_goes_on(made: WorkPlace) -> None:
    """Given a steering of rn 0.19.0, standing in the construction with what it made in the
    user's hands and no task left.
    When the message is asked with nothing to ask, the work is marked signed, the message is asked
    with a question, an aim gives a decision, and the user's judgment is settled and then signed.
    Then the first two are refused, the question stays in the message after the aim, and once it's
    settled the message asks nothing and the flow ends."""
    older_phases = [
        {"stage": "hearing", "word": "given"},
        {"stage": "development-and-tests", "word": "handed"},
        {"stage": "inspection", "word": "awaited"},
    ]
    held_by_older = rn_files.flowing([], rn_files.older_flow("development-and-tests", older_phases))
    steering(made, held_by_older)
    for argv in (("say",), ("mark", "signed")):
        code, out, err = call(made, *argv)
        assert (code, out, "their judgment" in err) == (1, "", True)
    assert unchanged(made)
    question = "投稿文はこのままでよいですか。"
    assert question in call(made, "say", words=question)[1]
    decisions = [*rn_files.aim()["decisions"], "A fact."]
    assert call(made, "aim", words=json.dumps({"decisions": decisions}))[0] == 0
    assert question in call(made, "say")[1]
    assert call(made, "settle", "1", words="Yes, as they are.")[1] == INSPECT
    assert ("awaited" in rn_files.held_steering(made), question in call(made, "say")[1]) == (
        False,
        False,
    )
    ended = rn_files.standing_at(None, phases=rn_files.OLDER_COURSE, language="ja")
    inspected(made)
    assert call(made, "mark", "signed") == (0, MERGE, "")
    assert rn_files.held_steering(made)["flow"] == ended


def test_an_aim_that_drops_what_the_user_decided_names_it(made: WorkPlace) -> None:
    """Given a work whose decisions hold one of the user's and one of rn's own.
    When an aim leaves both out.
    Then its answer names the user's alone."""
    theirs, own = "The user chose yen.", "One file holds the rules."
    steering(made, {**rn_files.steering(), "decisions": [theirs, own]})
    out = call(made, "aim", words=json.dumps({"decisions": ["A fact."]}))[1]
    assert (THEIRS_GONE + f"- {theirs}\n" in out, own in out) == (True, False)


def test_a_refactoring_of_code_in_a_flow_takes_each_best_practice_that_made_it(
    made: WorkPlace,
) -> None:
    """Given a steering standing in the refactoring of the basic flow, whose task of code waits
    on its refactorer.
    When its next role is started.
    Then it gives the refactorer, 01-refactor, refactor-code, and the best practices of
    software-design, test-design, and code, each as the kind's."""
    task = {**rn_files.REFACTORING, "next": "refactorer"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    folder = os.path.join(rounds_of(made), "01-refactor")
    kinds = ("software-design", "test-design", "code")
    lines = [
        ("Worktree", made.worktree),
        ("Scratch", scratch_of(made, "001")),
        ("Task", rn_files.REFACTORING["task"]),
        ("For", rn_files.REFACTORING["for"]),
        ("Steering", made.steering),
        ("Kind", "code"),
        ("Round", folder),
        ("Refactor best practice", practice_of("refactor-code")),
        *[("Kind's best practice", practice_of(kind)) for kind in kinds],
    ]
    assert starts(made, "refactorer", folder) == text_of(lines)


@pytest.mark.parametrize("phase", ["refactoring", "construction"], ids=["in-a-flow", "older-rn"])
def test_the_evaluator_judges_a_refactoring_by_its_refactor_best_practice(
    made: WorkPlace, phase: str
) -> None:
    """Given a task of code that names refactor-code, of the refactoring or of an older rn's
    construction, its 01-refactor made and its evaluator next.
    When its next role is started.
    Then judges-by.json holds the goal of refactor-code alone."""
    task = {**rn_files.REFACTORING, "phase": phase, "next": "evaluator", "entry": "01-refactor"}
    steering(made, rn_files.flowing([task], rn_files.standing_at(phase)))
    folder = os.path.join(rounds_of(made), "01-refactor")
    os.makedirs(folder)
    starts(made, "evaluator", folder)
    with open(os.path.join(folder, "judges-by.json"), encoding="utf-8") as f:
        assert json.load(f)["goals"] == {"refactor-code": rn_files.judged_by("refactor-code")}


def test_the_evaluator_of_a_refactoring_reads_what_stood_before_it(made: WorkPlace) -> None:
    """Given a task of the refactoring and a file not yet committed, which its refactorer changes
    before a stop cuts it off, and which is then started again.
    When the refactoring's evaluator is started.
    Then what it gets names a commit that holds the file as it stood before the refactorer, and
    the branch's own commit then for a computer without that one."""
    path = os.path.join(made.worktree, "invoice.md")
    with open(path, "w", encoding="utf-8") as f:
        f.write("before\n")
    task = {**rn_files.REFACTORING, "next": "refactorer"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    folder = os.path.join(rounds_of(made), "01-refactor")
    pushed = rn_files.git(made.worktree, "rev-parse", "HEAD").strip()
    starts(made, "refactorer", folder)
    with open(path, "w", encoding="utf-8") as f:
        f.write("after\n")
    assert call(made, "stop")[0] == 0
    starts(made, "refactorer", folder)
    task = {**task, "next": "evaluator", "entry": "01-refactor"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    said = dict(
        line.split(": ", 1) for line in starts(made, "evaluator", folder).strip().splitlines()
    )
    commit = said["Before the refactoring"].split()[2]
    assert rn_files.git(made.worktree, "show", f"{commit}:invoice.md").strip() == "before"
    assert f"it isn't here, read {pushed} in its place" in said["Before the refactoring"]


def test_an_older_record_of_what_stood_before_a_refactoring_is_still_read(made: WorkPlace) -> None:
    """Given a refactoring whose record, by an older rn, holds the commit of what stood alone.
    When its evaluator is started.
    Then what it gets names that commit, and no other in its place."""
    task = {**rn_files.REFACTORING, "next": "refactorer"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    folder = os.path.join(rounds_of(made), "01-refactor")
    starts(made, "refactorer", folder)
    with open(os.path.join(folder, "stood"), "w", encoding="utf-8") as f:
        f.write("abc123\n")
    task = {**task, "next": "evaluator", "entry": "01-refactor"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    given = starts(made, "evaluator", folder)
    assert "`git show abc123:<path>`" in given
    assert "in its place" not in given


def test_a_refactorer_is_not_started_where_what_stands_cannot_be_recorded(
    made: WorkPlace,
) -> None:
    """Given a task of the refactoring, on a branch that holds no commit.
    When its refactorer is started.
    Then it's refused with what git said, and leaves no folder of its own."""
    task = {**rn_files.REFACTORING, "next": "refactorer"}
    steering(made, rn_files.flowing([task], rn_files.standing_at("refactoring")))
    rn_files.git(made.worktree, "checkout", "-q", "--orphan", "bare")
    code, printed, said = call(made, "start", rn_files.COMMAND_ID)
    assert (code, printed) == (1, "")
    assert f"git read-tree can't record {made.worktree} as it stands: fatal" in said
    assert not os.path.exists(os.path.join(rounds_of(made), "01-refactor"))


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
        ("Scratch", scratch_of(made, "001")),
        ("Task", rn_files.SOFTWARE_DESIGN["task"]),
        ("For", rn_files.SOFTWARE_DESIGN["for"]),
        ("Steering", made.steering),
        ("Kind", "software-design"),
        ("Round", folder),
        ("Best practice", practice_of("software-design")),
        ("Best practice", practice_of("test-design")),
    ]
    assert starts(made, "generator", folder) == text_of(lines)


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
        ("Scratch", scratch_of(made, "001")),
        ("Task", rn_files.SOFTWARE_DESIGN["task"]),
        ("Round", folder),
        ("Judges by", judges),
    ]
    assert starts(made, "evaluator", folder) == text_of(lines)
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


def test_a_task_planned_at_the_inception_starts_before_the_phases_are_agreed(
    made: WorkPlace,
) -> None:
    """Given a work at its inception, with no tree and no phase agreed.
    When a plan gives it a task of the construction, and the task's generator is started.
    Then the agreement and the task are due, and the generator is given the best practice of the
    task's kind, then code's of its test."""
    opening = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, rn_files.flowing([], opening, False))
    assert planned(made, rn_files.TASKS[0]) == (0, "", "")
    assert call(made, "due") == (0, due_of(AGREE, COMMAND_DUE), "")
    folder = os.path.join(rounds_of(made), "01-content")
    want = given(made, "generator", *kept(made, "Round", folder))
    assert starts(made, "generator", folder) == want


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
    if words.strip():
        answer = call(work, "plan", words=words)
        if answer[0]:
            return answer
    return call(work, "start", "decomposer")


def decomposer_given(work: WorkPlace, *facts: str) -> str:
    lines = [("Worktree", work.worktree), ("Steering", work.steering), ("Closed", work.closed)]
    return text_of([*lines, *[("Fact", each) for each in facts], ("Plan", work.plan)])


def decomposer_left(work: WorkPlace) -> str:
    return left_in(os.path.dirname(work.plan))


def test_the_decomposer_is_started_with_each_fact_and_again_after_a_stop(made: WorkPlace) -> None:
    """Given the walkthrough's steering.
    When a decomposer is started after a fact over two lines, then, once `steering stop` says that
    a stop cut it off, again with nothing new.
    Then each start names the file that holds the fact on one line, and the steering holds the
    fact as asked."""
    steering(made, rn_files.steering())
    want = (0, line_of("decomposer", os.path.dirname(made.plan)), "")
    first = asks(made, "Print\nin yen.\n")
    text = decomposer_left(made)
    call(made, "stop")
    assert (first, asks(made, "")) == (want, want)
    assert text == decomposer_left(made) == decomposer_given(made, "Print in yen.")
    assert rn_files.held_steering(made) == {
        **rn_files.steering(),
        "asked": ["Print\nin yen."],
        "running": [{"part": "decomposer"}],
    }


def test_a_fact_given_while_a_plan_is_out_is_given_to_the_next_decomposer(made: WorkPlace) -> None:
    """Given the walkthrough's steering and a decomposer started with a fact, its plan still out.
    When another fact is given, the decomposer's plan is taken, and a decomposer is started.
    Then the second fact starts none as it's given, giving what's due alone, and the next
    decomposer is started with it alone."""
    steering(made, rn_files.steering())
    asks(made, "Print in yen.")
    tasks_due = [COMMAND_DUE, GUIDE_DUE]
    assert call(made, "plan", words="Add a second page.") == (0, due_of(*tasks_due), "")
    planned(made, *rn_files.tasks())
    assert asks(made, "")[0] == 0
    assert decomposer_left(made) == decomposer_given(made, "Add a second page.")


def test_a_decomposer_is_not_started_with_no_fact(made: WorkPlace) -> None:
    """Given the walkthrough's steering, with no fact waiting.
    When a decomposer is started with nothing on stdin.
    Then it gives 1 asking for the fact, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = asks(made, " \n")
    assert (code, "no fact waits for a plan" in err, unchanged(made)) == (1, True, True)


def test_a_decomposer_is_not_started_once_the_flow_has_ended(made: WorkPlace) -> None:
    """Given a steering whose flow has ended.
    When a decomposer is started with a fact.
    Then it gives 1 saying to open the flow anew, and changes nothing, as no plan could put a task
    in an ended flow."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    code, _, err = asks(made, "Add a second page.")
    assert (code, "open it anew" in err, unchanged(made)) == (1, True, True)


def test_a_task_not_under_way_starts_only_once_the_decomposer_is_asked(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a fact that waits and no plan out, its command with a
    Round begun and its guide with none.
    When each task's next role is started, then a decomposer, then the guide's again.
    Then the command's starts, and the guide's is refused until the decomposer is started."""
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
    """Given the walkthrough's steering and a decomposer started with a fact.
    When the decomposer ends on a plan that keeps the guide and adds a task.
    Then the steering holds the plan's tasks and what ends the work and no fact, and the plan's
    folder is gone."""
    steering(made, rn_files.steering())
    asks(made, "A fact.")
    write_files(os.path.dirname(made.plan), {"apart.md": "001: nothing can start now.\n"})
    new = {**NAMED, "task": "Print.", "kind": "code", "phase": "construction", "needs": []}
    assert planned(made, rn_files.tasks()[1], new) == (0, "", "")
    want: dict[str, Any] = {**rn_files.steering((rn_files.GUIDE_ID,)), "end": rn_files.PLAN_END}
    want["tasks"].append({"id": "003", **new, "next": "generator"})
    want["planned"] = {"completed": 0, "decisions": len(want["decisions"])}
    assert (rn_files.held_steering(made), os.path.exists(os.path.dirname(made.plan))) == (
        want,
        False,
    )


def test_what_a_plan_knew_nothing_of_is_told_where_what_is_next_is_looked_at(
    made: WorkPlace,
) -> None:
    """Given a plan of the command and of a guide that waits for a word of the user's, just taken.
    When what's due is asked, then the command is made and done, a decision added, and what's due
    asked again.
    Then nothing is told of the plan at first, and as the command's end frees nothing, that a task
    completed since is told, then the decision too, as a plan asked about at each small step would
    never be carried out."""
    steering(made, rn_files.steering())
    asks(made, "A fact.")
    command, guide = rn_files.tasks()
    assert planned(made, command, {**guide, "needs": [{"what": "The user's word."}]})[0] == 0
    assert call(made, "due")[2] == ""
    assert call(made, "make", rn_files.COMMAND_ID)[0] == 0
    assert (
        "before 1 of its tasks completed and 0 more" in call(made, "done", rn_files.COMMAND_ID)[2]
    )
    decisions = [*rn_files.held_steering(made)["decisions"], "Print in yen."]
    aim = {**rn_files.aim(), "decisions": decisions}
    assert call(made, "aim", words=json.dumps(aim))[0] == 0
    assert "before 1 of its tasks completed and 1 more" in call(made, "due")[2]


def test_a_plan_of_no_task_is_taken_once_the_flow_has_ended(made: WorkPlace) -> None:
    """Given a steering whose flow ended while its decomposer ran.
    When the decomposer ends on a plan of no task.
    Then it's taken."""
    steering(made, rn_files.flowing([], rn_files.standing_at(None)))
    assert planned(made) == (0, "", "")
    assert rn_files.held_steering(made)["end"] == rn_files.PLAN_END


@pytest.mark.parametrize("said", ["", "done", "missing", "another-file"])
def test_a_decomposer_whose_reply_names_no_plan_keeps_going(made: WorkPlace, said: str) -> None:
    """Given the walkthrough's steering.
    When the decomposer ends with no words, with no path last, or naming last a plan that isn't
    there or another file.
    Then it gives 2 saying to end the reply with plan.json's path, and changes nothing."""
    steering(made, rn_files.steering())
    reply = {"": "", "done": "done", "missing": made.plan, "another-file": made.steering}[said]
    given = {"agent_type": "rn:decomposer", "last_assistant_message": reply}
    code, _, err = role_main(["ended"], json.dumps(given), rn_files.RN)
    assert (code, "absolute path of the plan.json" in err, unchanged(made)) == (2, True, True)


def architect_line(work: WorkPlace) -> str:
    path = os.path.join(os.path.dirname(work.design), "given.md")
    return (
        f"fork\t-\tYou're now rn's architect, not its orchestrator. {BY_PRINCIPLES}. Then read"
        f" {rn_files.RN}/domain/architect.md whole, where rn's folder, `${{CLAUDE_PLUGIN_ROOT}}`,"
        f" is {rn_files.RN}, and carry it out by {path}.\n"
    )


def architect_given(work: WorkPlace, *facts: str) -> str:
    lines = [("Worktree", work.worktree), ("Steering", work.steering), ("Closed", work.closed)]
    return text_of([*lines, *[("Fact", each) for each in facts], ("Design", work.design)])


def architect_left(work: WorkPlace) -> str:
    return left_in(os.path.dirname(work.design))


def redesigns(work: WorkPlace, words: str, *broken: str) -> tuple[int, str, str]:
    if words.strip() or broken:
        answer = call(work, "design", *broken, words=words)
        if answer[0]:
            return answer
    return call(work, "start", "architect")


def designing(design: dict[str, Any], *broken: str) -> dict[str, Any]:
    return {"design": design, "broken": list(broken)}


def architect_ends(work: WorkPlace, value: Any) -> tuple[int, str, str]:
    rn_files.write_json(work.design, value)
    given = {"agent_type": "fork", "last_assistant_message": work.design}
    return role_main(["ended"], json.dumps(given), rn_files.RN)


REDESIGNED = {**rn_files.SETTLED, "direction": "One command prints every page of an invoice."}
DESIGNED = "the architect settled the design, in the steering's `design`"
NEW = {**NAMED, "task": "Print.", "kind": "code", "phase": "construction", "needs": []}


def test_a_changed_purpose_makes_the_design_due_and_no_plan(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its design settled, and an aim that gives a purpose.
    When it's given to `steering aim`.
    Then the architect is due and no decomposer, both tasks, not under way, wait for the plan, and
    the change waits for the architect."""
    steering(made, rn_files.steering())
    aim = {**rn_files.aim(), "purpose": rn_files.PURPOSE}
    code, out, _ = call(made, "aim", words=json.dumps(aim))
    waits = ["waits\t001\tthe plan", "waits\t002\tthe plan"]
    assert (code, out.split("\n")[:3]) == (0, ["start\tarchitect", *waits])
    assert rn_files.held_steering(made)["redesign"] == {"facts": ["an aim changed the purpose"]}
    assert "facts" not in rn_files.held_steering(made)


OUT = "the architect designs the whole again, so what stands on this waits for the design: "


def test_the_architect_is_started_with_each_fact_and_again_after_a_stop(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose.
    When an architect is started after a fact over two lines, then, once `steering stop` says that
    a stop cut it off, again with nothing new.
    Then each start is a fork's that names the file holding the fact on one line, and the steering
    holds the fact as asked."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    want = (0, architect_line(made), "")
    first = redesigns(made, "Print\nin yen.\n")
    text = architect_left(made)
    call(made, "stop")
    assert (first, redesigns(made, "")) == (want, want)
    assert text == architect_left(made) == architect_given(made, "Print in yen.")
    assert rn_files.held_steering(made)["redesign"] == {"asked": ["Print\nin yen."]}


def test_the_first_design_of_a_work_with_no_task_is_asked_with_no_fact(made: WorkPlace) -> None:
    """Given a work at its inception with a purpose, no design, and no task.
    When an architect is started with nothing on stdin.
    Then it's started with the fact that the work has no design yet."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    value = {**rn_files.flowing([], flow), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    assert redesigns(made, "")[0] == 0
    assert architect_left(made) == architect_given(made, "the work has no design yet")


def test_an_older_rns_tasks_with_a_purpose_and_no_design_ask_for_one(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose and no design, as an older rn planned it.
    When `steering due` runs, then an architect is started with nothing on stdin.
    Then the architect is due and both tasks wait, with the steering as it was, and the architect is
    started with the fact that the work has no design yet."""
    value = {**rn_files.steering(), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    out = call(made, "due")[1]
    waits = ["waits\t001\tthe plan", "waits\t002\tthe plan"]
    assert (out.split("\n")[:3], unchanged(made)) == (["start\tarchitect", *waits], True)
    assert redesigns(made, "")[0] == 0
    assert architect_left(made) == architect_given(made, "the work has no design yet")


@pytest.mark.parametrize(
    ("argv", "words", "says"),
    [
        (("design", "009"), "A fact.", "no task left has the id 009"),
        (("design",), " ", "nothing new is given; give the architect"),
        (("plan",), " \n", "nothing new is given; give the decomposer"),
        (("start", "architect"), "", "no fact waits for a design"),
    ],
    ids=["unknown-id", "no-words-to-design", "no-words-to-plan", "no-fact"],
)
def test_what_is_new_or_an_architect_that_can_not_be_taken_is_refused_and_changes_nothing(
    made: WorkPlace, argv: tuple[str, ...], words: str, says: str
) -> None:
    """Given the walkthrough's steering with a purpose and its design settled.
    When a fact is given with an id that no task left has, or with no words, or an architect is
    started with no fact.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    code, _, err = call(made, *argv, words=words)
    assert (code, says in err, unchanged(made)) == (1, True, True)


def test_a_new_thing_while_a_design_is_out_waits_for_the_next_architect(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose, and an architect started with a fact, its
    design still out.
    When another fact is given twice, and the architect ends on its design.
    Then the second fact waits once and starts none as it's given, and after the design it waits
    for the next architect, while the first goes on to the decomposer with the design's own."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    tasks_due = [COMMAND_DUE, GUIDE_DUE]
    due = (0, due_of(*tasks_due), "")
    again = [call(made, "design", words="Add a second page.") for _ in range(2)]
    assert again == [due, due]
    assert architect_ends(made, designing(REDESIGNED)) == (0, "", "")
    now = rn_files.held_steering(made)
    assert (now["design"], now["redesign"], now["facts"]) == (
        REDESIGNED,
        {"facts": ["Add a second page."]},
        ["Print in yen.", DESIGNED],
    )
    assert not os.path.exists(os.path.dirname(made.design))
    assert call(made, "due")[1].startswith("start\tarchitect\n")


def test_a_broken_task_waits_while_each_other_goes_on(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose.
    When a fact that breaks what the command stands on is given, an architect is started, then
    each task's next role is.
    Then the command waits for the design and is refused, and the guide waits only until the
    architect starts."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    code, out, _ = call(made, "design", rn_files.COMMAND_ID, words="Print in yen.")
    waits = "waits\t001\tthe design, then its plan\n"
    held_back = "waits\t002\tthe plan\n"
    assert (code, out) == (0, due_of("start\tarchitect\n", waits, held_back))
    assert call(made, "start", "architect") == (0, architect_line(made), "")
    assert call(made, "due") == (0, due_of(GUIDE_DUE, waits), "")
    refused, _, err = call(made, "start", rn_files.COMMAND_ID)
    assert (refused, "task 001 waits for the design" in err) == (1, True)
    assert call(made, "start", rn_files.GUIDE_ID)[0] == 0


def test_the_plan_made_along_the_new_design_frees_what_waited(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a purpose, a decomposer started with a fact, its plan
    still out, and an architect started with a fact that breaks the command.
    When the decomposer ends on a plan that adds a task, then the architect on its design, and then
    a decomposer is started and ends on the same tasks.
    Then the command and the new task wait after the first plan, and none after the second."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    asks(made, "A fact.")
    redesigns(made, "Print in yen.", rn_files.COMMAND_ID)
    planned(made, *rn_files.tasks(), NEW)
    assert rn_files.held_steering(made)["redesign"]["broken"] == ["001", "003"]
    architect_ends(made, designing(REDESIGNED))
    asks(made, "")
    planned(made, *rn_files.tasks(), {"id": "003", **NEW})
    assert "redesign" not in rn_files.held_steering(made)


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
    given = {"agent_type": "fork", "last_assistant_message": made.design}
    code, _, err = role_main(["ended"], json.dumps(given), rn_files.RN)
    assert (code, says in err, rn_files.held_steering(made)) == (2, True, rn_files.steering())


def test_a_settled_design_with_nothing_else_waiting_makes_the_plan_due(made: WorkPlace) -> None:
    """Given a work at its inception with a purpose, no design, and no task, its architect
    started.
    When the architect ends on its design.
    Then the steering holds the design with nothing left to wait for it, and the decomposer is
    due."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    value = {**rn_files.flowing([], flow), "purpose": rn_files.PURPOSE}
    del value["design"]
    steering(made, value)
    redesigns(made, "")
    assert architect_ends(made, designing(rn_files.SETTLED)) == (0, "", "")
    now = rn_files.held_steering(made)
    assert (now["design"], "redesign" in now) == (rn_files.SETTLED, False)
    assert call(made, "due")[1].startswith("start\tdecomposer\n")


def test_a_plan_made_before_a_design_leaves_its_new_tasks_waiting_once_the_design_is_in(
    made: WorkPlace,
) -> None:
    """Given a decomposer started along one design, and an architect who then settles another.
    When its plan, which adds a task, is taken.
    Then the new task waits for the plan made along the design."""
    value = {
        **rn_files.steering((rn_files.COMMAND_ID,)),
        "asked": [DESIGNED],
        "redesign": {"asked": ["Print in yen."]},
        "running": [{"part": "decomposer"}, {"part": "architect"}],
    }
    steering(made, value)
    assert architect_ends(made, {"design": REDESIGNED, "broken": []}) == (0, "", "")
    assert planned(made, *rn_files.tasks((rn_files.COMMAND_ID,)), rn_files.TASKS[1])[0] == 0
    assert rn_files.held_steering(made)["redesign"] == {"broken": [rn_files.GUIDE_ID]}


def test_a_task_named_while_a_design_is_out_starts_no_second_architect(made: WorkPlace) -> None:
    """Given an architect at work.
    When a task that stands on what broke is named with no new fact.
    Then the task waits, and no architect is due."""
    out = {"redesign": {"asked": ["A fact."]}, "running": [{"part": "architect"}]}
    steering(made, {**rn_files.steering(), **out})
    code, said, _ = call(made, "design", rn_files.GUIDE_ID)
    assert (code, "architect" in said) == (0, False)
    assert rn_files.held_steering(made)["redesign"] == {
        "asked": ["A fact."],
        "broken": [rn_files.GUIDE_ID],
    }


def test_an_architect_started_again_is_given_what_came_since(made: WorkPlace) -> None:
    """Given an architect started with a fact, and another fact given while it was out.
    When, once `steering done` says that it ended with no design, an architect is started with
    nothing on stdin.
    Then it's started with both facts, and none is left for another."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    call(made, "design", words="Add a second page.")
    call(made, "done", "architect")
    assert redesigns(made, "")[0] == 0
    facts = ("Print in yen.", "Add a second page.")
    assert architect_left(made) == architect_given(made, *facts)
    assert rn_files.held_steering(made)["redesign"] == {
        "asked": ["Print in yen.", "Add a second page."]
    }


def test_a_decomposer_started_while_a_design_is_out_is_told_what_waits_for_it(
    made: WorkPlace,
) -> None:
    """Given a design settled before, and an architect started with a fact, its design still out.
    When a decomposer is started with a fact, again with nothing on stdin once
    `steering done` says that it failed, and it ends
    on a plan that adds a task.
    Then each start gives the fact and what the architect designs, and the new task doesn't
    wait."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    redesigns(made, "Print in yen.")
    want = decomposer_given(made, "A fact.", f"{OUT}Print in yen.")
    asks(made, "A fact.")
    first = decomposer_left(made)
    call(made, "done", "decomposer")
    assert asks(made, "")[0] == 0
    assert (first, decomposer_left(made)) == (want, want)
    planned(made, *rn_files.tasks(), NEW)
    assert rn_files.held_steering(made)["redesign"] == {"asked": ["Print in yen."]}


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
    assert rn_files.held_steering(made)["redesign"] == {
        "broken": [rn_files.COMMAND_ID, rn_files.GUIDE_ID]
    }


def test_an_older_works_inspection_is_planned_with_no_design(made: WorkPlace) -> None:
    """Given a work of an older rn in its inspection, with a purpose and no design.
    When a decomposer is started with a finding.
    Then it's started, and no design is asked for."""
    value = {
        **rn_files.flowing([], rn_files.standing_at("inspection")),
        "purpose": rn_files.PURPOSE,
    }
    del value["design"]
    steering(made, value)
    assert asks(made, "The total is off.")[0] == 0
    assert decomposer_left(made) == decomposer_given(made, "The total is off.")
    assert "architect" not in call(made, "due")[1]
    assert "redesign" not in rn_files.held_steering(made)


def test_a_plan_made_before_a_design_was_asked_for_leaves_its_new_tasks_waiting(
    made: WorkPlace,
) -> None:
    """Given a decomposer that is out, and then a new thing for the architect in the words that the
    decomposer was given.
    When its plan, which adds a task, is taken.
    Then the new task waits for the design."""
    held_now = {**rn_files.steering((rn_files.COMMAND_ID,)), "purpose": rn_files.PURPOSE}
    out = {"asked": ["Print in yen."], "running": [{"part": "decomposer"}]}
    steering(made, {**held_now, **out})
    assert redesigns(made, "Print in yen.")[0] == 0
    assert planned(made, *rn_files.tasks((rn_files.COMMAND_ID,)), rn_files.TASKS[1])[0] == 0
    waits = {"asked": ["Print in yen."], "broken": [rn_files.GUIDE_ID]}
    assert rn_files.held_steering(made)["redesign"] == waits


def test_a_flow_that_left_the_architecture_out_takes_it_once_an_architect_starts(
    made: WorkPlace,
) -> None:
    """Given an older rn's work in the construction, whose flow has no architecture phase.
    When an architect is started.
    Then the flow takes the phase, and the work stands in it, so that the user doesn't read that the
    work is tried whole while it's designed anew."""
    held_now = {**rn_files.steering((rn_files.COMMAND_ID,)), "purpose": rn_files.PURPOSE}
    steering(made, held_now)
    assert redesigns(made, "Print in yen.")[0] == 0
    flow = rn_files.held_steering(made)["flow"]
    phases = ["inception", "architecture", "construction", "inspection"]
    assert ([each["phase"] for each in flow["phases"]], flow["at"]) == (phases, "architecture")


def aside(work: WorkPlace, part: str, words: str = "") -> tuple[int, str, str]:
    return call(work, "aside", part, words=words)


def runs(work: WorkPlace) -> list[str]:
    return [each["part"] for each in rn_files.held_steering(work).get("running", [])]


def test_a_task_that_runs_is_not_due_and_not_started_again(made: WorkPlace) -> None:
    """Given the walkthrough's steering, its command's generator started.
    When what's due is asked, and the command is started again.
    Then the guide alone is due, and the second start is refused, saying to say first that the role
    ended."""
    at(made)
    call(made, "start", rn_files.COMMAND_ID)
    assert call(made, "due") == (0, GUIDE_DUE, "")
    code, _, err = call(made, "start", rn_files.COMMAND_ID)
    assert (code, "001 runs already" in err) == (1, True)


def test_a_part_that_is_no_task_runs_until_it_is_said_done(made: WorkPlace) -> None:
    """Given a work in its inspection with no task left.
    When the acceptance-tester is started and a search, with its name and what it's for, is put
    aside, each twice, the search in other words, then each is said done.
    Then the second acceptance-tester is refused, the search takes its new words, the
    acceptance-tester isn't due while it runs, and it's due again after."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    assert call(made, "start", "acceptance-tester")[0] == 0
    given = (0, f"Scratch: {scratch_of(made, 'search')}\n", "")
    assert aside(made, "search", "調査：作り直さないため\n") == given
    code, _, err = call(made, "start", "acceptance-tester")
    assert (code, "acceptance-tester runs already" in err) == (1, True)
    assert aside(made, "search", "2回目の調査: 1回目で見つからなかったため") == given
    search = {"part": "search", "name": "2回目の調査", "for": "1回目で見つからなかったため"}
    runs = rn_files.held_steering(made)["running"]
    assert ([each["part"] for each in runs], runs[1]) == (["acceptance-tester", "search"], search)
    inspector = (0, "start\tinspector\n", "")
    assert call(made, "due") == inspector
    assert call(made, "done", "acceptance-tester") == (0, INSPECT, "")
    assert call(made, "done", "search") == (0, LEARNED + INSPECT, "")
    assert "running" not in rn_files.held_steering(made)


def test_the_inspector_and_the_acceptance_tester_get_all_in_their_lines(made: WorkPlace) -> None:
    """Given a work in its inspection with a purpose and no task left.
    When the inspector and the acceptance-tester are started at once.
    Then both lines give the principles, the work, the worktree, the purpose, and the intent, the
    inspector's the steering too, and the acceptance-tester's the outcome and its scratch folder in
    the steering's place, as it knows nothing of how the product was made."""
    value = rn_files.flowing([], rn_files.standing_at("inspection"))
    steering(made, {**value, "purpose": rn_files.PURPOSE})
    work = f"Work: {made.folder}; Worktree: {made.worktree}"
    purpose = rn_files.PURPOSE
    work += f"; Purpose: {purpose['what']}; Intent: {purpose['why']}"
    assert os.path.isfile(PRINCIPLES)
    scratch = f"Scratch: {scratch_of(made, 'acceptance-tester')}"
    assert call(made, "start", "inspector", "acceptance-tester") == (
        0,
        (
            f"rn:inspector\tsonnet\t{BY_PRINCIPLES}. {work}; Steering: {made.steering};"
            f" Findings: {made.findings('inspector')}\n"
            f"rn:acceptance-tester\tsonnet\t{BY_PRINCIPLES}. {work};"
            f" Outcome: {rn_files.OUTCOME}; {scratch};"
            f" Findings: {made.findings('acceptance-tester')}\n"
        ),
        TO_KNOW,
    )


def inspector_ends(work: WorkPlace, *found: dict[str, Any], role: str = "inspector") -> None:
    rn_files.write_json(work.findings(role), {"findings": list(found)})
    assert ends(work, role) == (0, "", "")


def ends(work: WorkPlace, role: str = "inspector") -> tuple[int, str, str]:
    given = {"agent_type": f"rn:{role}", "last_assistant_message": f"Done.\n{work.folder}"}
    return role_main(["ended"], json.dumps(given), rn_files.RN)


def inspected(work: WorkPlace) -> None:
    for role in ("inspector", "acceptance-tester"):
        if role not in runs(work):
            call(work, "start", role)
        inspector_ends(work, role=role)


def committed(work: WorkPlace, files: dict[str, str]) -> None:
    write_files(work.worktree, files)
    git(work.worktree, "add", "-A")
    git(work.worktree, "commit", "-q", "-m", "change")


def test_a_mend_after_the_inspection_is_read_once_more_alone_before_the_merge(
    made: WorkPlace,
) -> None:
    """Given a work in its inspection, whose inspector has ended.
    When what's due is asked, a mend is committed, an aim adds a decision, the work is signed, and
    the inspector is started and ends again.
    Then the inspector is due only from the mend until its new end, the signing is refused in
    between, naming the mended file, and the second start names the commit that the first read, so
    that each inspection reads less than the one before and the inspections come to an end."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    first = git(made.worktree, "rev-parse", "HEAD").strip()
    assert "Inspected before" not in call(made, "start", "inspector")[1]
    inspector_ends(made)
    tester = (0, "start\tacceptance-tester\n", "")
    assert call(made, "due") == tester
    committed(made, {"src/total.py": "TOTAL = 1\n"})
    assert call(made, "aim", words=json.dumps({"decisions": ["Print in yen."]}))[0] == 0
    assert call(made, "due") == (0, INSPECT, "")
    code, _, err = call(made, "mark", "signed")
    assert (code, "none has read what changed since: src/total.py;" in err) == (1, True)
    assert f"; Inspected before: {first}; Findings: " in call(made, "start", "inspector")[1]
    inspector_ends(made)
    assert call(made, "due") == tester
    call(made, "start", "acceptance-tester")
    inspector_ends(made, role="acceptance-tester")
    assert call(made, "mark", "signed")[0] == 0


COMMENTS = {"what": "Comments go stale.", "where": ["src/a.py:1", "src/b.py:2"]}
SLOW = {"what": "They wait a minute.", "where": ["the first print"]}


def test_each_finding_waits_until_it_is_mended_or_left_with_what_the_user_reads(
    made: WorkPlace,
) -> None:
    """Given a work in its inspection, whose inspector found two things and whose acceptance-tester
    one.
    When the merge is signed, the message asked, one answer leaves two of them, first with no
    words, an aim adds a decision, and the last is mended.
    Then each is due with its places, none is signed or shown as left while one waits, a finding is
    left only with words, and once none waits, the message tells the user what's left as it is and
    that nothing is left to do, and the inspection can be signed."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector", "acceptance-tester")
    inspector_ends(made, COMMENTS, SLOW)
    inspector_ends(made, SLOW, role="acceptance-tester")
    slow = "They wait a minute. (the first print)\n"
    due = f"weigh\tf1\tComments go stale. (src/a.py:1, src/b.py:2)\nweigh\tf2\t{slow}"
    assert call(made, "due") == (0, f"{FOUND}{due}weigh\tf3\t{slow}", "")
    assert not os.path.exists(made.findings("inspector"))
    code, _, err = call(made, "mark", "signed")
    assert (code, "f1\tComments go stale." in err) == (1, True)
    code, _, err = call(made, "weigh", "f2", "f3", "left")
    assert (code, "nothing would tell" in err) == (1, True)
    reason = "印刷に1分かかる: 前からで、\n急ぐ人がいないため"
    assert call(made, "weigh", "f2", "f3", "left", words=reason)[0] == 0
    said = call(made, "say", words="Merge it?")[1]
    assert ("直さずに残すこと" in said, said.endswith("**残り:** 1件\n")) == (False, True)
    assert call(made, "aim", words=json.dumps({"decisions": ["Print in yen."]}))[0] == 0
    assert call(made, "weigh", "f1", "mended")[0] == 0
    said = call(made, "say", words="Merge it?")[1]
    left = "**見つけて、直さずに残すこと**\n- 印刷に1分かかる: 前からで、 急ぐ人がいないため\n"
    assert (left in said, said.endswith("**残り:** 0件\n")) == (True, True)
    assert call(made, "mark", "signed")[0] == 0


@pytest.mark.parametrize(
    ("argv", "says"),
    [
        (("f1", "f9", "mended"), "no finding f9 waits; name those that do: f1"),
        (("f1", "completed"), "mended or left, not 'completed'"),
        (("001", "002", "completed"), "one task, or the findings"),
    ],
    ids=["unknown", "another-answer", "two-tasks"],
)
def test_an_answer_that_settles_no_finding_is_refused_and_changes_nothing(
    made: WorkPlace, argv: tuple[str, ...], says: str
) -> None:
    """Given a work with one finding that waits.
    When an answer names a finding that doesn't wait, one that a finding doesn't take, or two tasks.
    Then it gives 1 and says why, and changes nothing."""
    value = {**rn_files.steering(), "findings": [{"id": "f1", "by": "inspector", **COMMENTS}]}
    steering(made, value)
    code, _, err = call(made, "weigh", *argv)
    assert (code, says in err, unchanged(made)) == (1, True, True)


def test_an_inspector_that_failed_or_wrote_wrong_findings_can_be_started_again(
    made: WorkPlace,
) -> None:
    """Given a work in its inspection, whose inspector has started.
    When it ends with no findings written, then with some that aren't in their form, then is said
    done as failed, and another starts and ends with none.
    Then the first two ends keep it going and say what to write, the failed one leaves the inspector
    due, and the new one finds nothing of the old file and leaves only the acceptance test due."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    code, _, err = ends(made)
    assert (code, f"{made.findings('inspector')} isn't there" in err) == (2, True)
    write_files(made.folder, {os.path.basename(made.findings("inspector")): "{"})
    code, _, err = ends(made)
    assert (code, "what you found" in err) == (2, True)
    assert "start\tinspector\n" in call(made, "done", "inspector")[1]
    call(made, "start", "inspector")
    assert not os.path.exists(made.findings("inspector"))
    inspector_ends(made)
    assert call(made, "due") == (0, "start\tacceptance-tester\n", "")


def test_what_an_inspector_finds_when_asked_again_after_its_end_waits_too(
    made: WorkPlace,
) -> None:
    """Given a work whose inspector ended with one finding.
    When the orchestrator asks it more, and it ends again with another.
    Then both wait, each by a name of its own."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    inspector_ends(made, COMMENTS)
    inspector_ends(made, SLOW)
    held = rn_files.held_steering(made)["findings"]
    assert [(each["id"], each["what"]) for each in held] == [
        ("f1", COMMENTS["what"]),
        ("f2", SLOW["what"]),
    ]


def test_an_inspection_that_an_older_rn_started_ends_with_no_findings_file(
    made: WorkPlace,
) -> None:
    """Given a work whose inspector and acceptance-tester an rn started before the findings had a
    file.
    When each ends, with its findings in its reply alone.
    Then both end, and both are due once more, as no one could tell which commit they read."""
    value = rn_files.flowing([], rn_files.standing_at("inspection"))
    value["running"] = [{"part": "inspector"}, {"part": "acceptance-tester"}]
    steering(made, value)
    assert (ends(made), ends(made, "acceptance-tester")) == ((0, "", ""), (0, "", ""))
    assert call(made, "due") == (0, INSPECT, "")


def test_the_inspection_is_due_before_the_merge_is_asked_while_the_way_awaits_its_word(
    made: WorkPlace,
) -> None:
    """Given a work whose way still awaits the user's word, with all that was planned made.
    When what's due is asked, then again once both parts of the inspection ended.
    Then both are due beside the word at first, and the word alone after."""
    flow = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception")
    steering(made, {**rn_files.flowing([], flow), "planned": {"completed": 0, "decisions": 1}})
    assert call(made, "due") == (0, AGREE + INSPECT, "")
    call(made, "start", "inspector", "acceptance-tester")
    inspector_ends(made)
    inspector_ends(made, role="acceptance-tester")
    assert call(made, "due") == (0, AGREE, "")


def test_what_is_mended_of_an_acceptance_tests_findings_is_tried_again_alone(
    made: WorkPlace,
) -> None:
    """Given a work whose acceptance-tester found two things and whose inspector one.
    When the inspector's and one of the tester's are mended, the tester starts, the other is mended
    while it runs, and it ends, starts, and ends again.
    Then the tester is due until each mend was tried, each start names only what was mended before
    it, and the signing is refused until then, so that no one goes the whole way twice."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector", "acceptance-tester")
    inspector_ends(made, COMMENTS)
    inspector_ends(made, SLOW, {**SLOW, "what": "They see no total."}, role="acceptance-tester")
    call(made, "weigh", "f1", "f2", "mended")
    assert "start\tacceptance-tester\n" in call(made, "due")[1]
    first = call(made, "start", "acceptance-tester")[1]
    call(made, "weigh", "f3", "mended")
    inspector_ends(made, role="acceptance-tester")
    assert call(made, "due") == (0, "start\tacceptance-tester\n", "")
    assert "none has tried again what was mended" in call(made, "mark", "signed")[2]
    second = call(made, "start", "acceptance-tester")[1]
    inspector_ends(made, role="acceptance-tester")
    slow, total = "They wait a minute. (the first print)", "They see no total. (the first print)"
    assert (f"Mended since: {slow}; Findings: " in first) and (total not in first)
    assert f"Mended since: {total}; Findings: " in second
    assert call(made, "mark", "signed")[0] == 0


def test_what_only_needs_tidying_comes_after_the_rest_and_is_left_without_telling_the_user(
    made: WorkPlace,
) -> None:
    """Given a work whose inspector found something to tidy and then what keeps people from the
    purpose.
    When what's due is asked, and both are left, each with its reason.
    Then what keeps people from the purpose is due first, the message shows its reason alone, and
    the steering holds the other's too."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    inspector_ends(made, {**COMMENTS, "tidying": True}, SLOW)
    due = call(made, "due")[1].splitlines()
    assert [each for each in due if "\tf" in each] == [
        "weigh\tf2\tThey wait a minute. (the first print)",
        "tidy\tf1\tComments go stale. (src/a.py:1, src/b.py:2)",
    ]
    call(made, "weigh", "f1", "left", words="コメントが残る: 元からあるため")
    call(made, "weigh", "f2", "left", words="1分待つ: 急ぐ人がいないため")
    call(made, "start", "acceptance-tester")
    inspector_ends(made, role="acceptance-tester")
    said = call(made, "say", words="Merge it?")[1]
    assert ("1分待つ" in said, "コメントが残る" in said) == (True, False)
    assert rn_files.held_steering(made)["untidied"] == ["コメントが残る: 元からあるため"]


@pytest.mark.parametrize("role", ["inspector", "acceptance-tester"])
def test_what_a_role_finds_after_a_mend_is_mended_only_by_a_new_design(
    made: WorkPlace, role: str
) -> None:
    """Given a work whose role found two troubles, both mended, and found another as it looked
    again.
    When it's said to be mended, then a new design comes, and it's said again.
    Then only the first two and the last are taken, and what's due sends it to the design until
    then, so that no mend is laid on another."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", role)
    inspector_ends(made, SLOW, COMMENTS, role=role)
    assert call(made, "weigh", "f1", "mended")[0] == 0
    assert call(made, "weigh", "f2", "mended")[0] == 0
    call(made, "start", role)
    inspector_ends(made, SLOW, role=role)
    assert "design\tf1\tThey wait a minute." in call(made, "due")[1]
    code, _, err = call(made, "weigh", "f1", "mended")
    assert (code, "`steering design`" in err) == (1, True)
    redesigns(made, "The first print is slow again.")
    assert architect_ends(made, designing(REDESIGNED))[0] == 0
    assert "weigh\tf1\tThey wait a minute." in call(made, "due")[1]
    assert call(made, "weigh", "f1", "mended")[0] == 0


def test_new_tasks_call_for_a_new_acceptance_test_and_a_new_target_starts_with_none_left(
    made: WorkPlace,
) -> None:
    """Given a work that was judged and left something as it is, in its inspection, then with its
    flow ended.
    When a plan gives it a task, and when an aim gives its next target.
    Then the plan takes out the judgment and keeps what's left, and the aim takes out both."""
    held = {"judged": "abc", "mended": ["Slow."], "remedied": True, "left": ["遅い: 急がないため"]}
    held["untidied"] = ["名前が2つある: 次に変える時に直すため"]
    steering(made, {**rn_files.steering(at="inspection"), **held})
    assert planned(made, *rn_files.tasks((rn_files.GUIDE_ID,)))[0] == 0
    now = rn_files.held_steering(made)
    assert {key for key in held if key in now} == {"left", "untidied"}
    steering(made, {**rn_files.flowing([], rn_files.standing_at(None)), **held})
    aim = {"decisions": [], "flow": rn_files.told_flow()}
    assert call(made, "aim", words=json.dumps(aim))[0] == 0
    assert not set(held) & set(rn_files.held_steering(made))


def test_what_no_one_wrote_for_the_product_calls_for_no_new_inspection(made: WorkPlace) -> None:
    """Given a work whose inspector has ended, in a repository that marks its build's output as
    generated.
    When the work's record, a lock file, the build's output, and what main brings by a merge change.
    Then the inspector isn't due."""
    committed(made, {".gitattributes": "dist/** linguist-generated\n"})
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    inspector_ends(made)
    git(made.worktree, "checkout", "-q", "-b", "other")
    committed(made, {"other.py": "OTHER = 1\n"})
    git(made.worktree, "checkout", "-q", "-")
    written = {"dist/page.js": "1", "mise.lock": "1", "app/package-lock.json": "{}"}
    committed(made, {**written, f"{FOLDER}/note.md": "A note.\n"})
    git(made.worktree, "merge", "-q", "--no-edit", "other")
    assert call(made, "due") == (0, "start\tacceptance-tester\n", "")


def test_a_conflict_resolved_in_a_merge_calls_for_a_new_inspection(made: WorkPlace) -> None:
    """Given a work whose inspector has ended, and a file that main and the branch each changed.
    When main is merged, with the conflict resolved by hand.
    Then the inspector is due again."""
    committed(made, {"price.py": "PRICE = 1\n"})
    git(made.worktree, "checkout", "-q", "-b", "other")
    committed(made, {"price.py": "PRICE = 2\n"})
    git(made.worktree, "checkout", "-q", "-")
    committed(made, {"price.py": "PRICE = 3\n"})
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    inspector_ends(made)
    git(made.worktree, "merge", "-q", "--no-commit", "-s", "ours", "other")
    committed(made, {"price.py": "PRICE = 4\n"})
    assert call(made, "due") == (0, INSPECT, "")


def test_a_rewritten_branch_is_inspected_whole_again(made: WorkPlace) -> None:
    """Given a work whose inspector has ended.
    When the commit that it read is rewritten.
    Then the inspector is due, the signing is refused, and its start names no commit read before."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "inspector")
    inspector_ends(made)
    git(made.worktree, "commit", "-q", "--amend", "-m", "rewritten")
    assert call(made, "due") == (0, INSPECT, "")
    code, _, err = call(made, "mark", "signed")
    assert (code, "all of it" in err) == (1, True)
    assert "Inspected before" not in call(made, "start", "inspector")[1]


def test_the_maker_and_the_inspector_get_the_best_practice_of_each_kind_the_users_first(
    made: WorkPlace,
) -> None:
    """Given a closed task of the kind code, a canceled one of the kind prompt, one of a kind that
    rn no longer has, and the user's own best practice for the kind readme.
    When the orchestrator makes a readme that no plan holds, an aim adds a decision, and then the
    inspector starts.
    Then the orchestrator gets the user's best practice, and the inspector gets the code's of rn and
    the user's for the readme alone."""
    own = os.path.join(made.worktree, ".rn", "best-practices", "readme")
    write_files(own, {"best-practice.json": "{}"})
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    task = {**rn_files.tasks()[0], "kind": "code", "closed": "completed"}
    others = [
        {**task, "id": "008", "kind": "prompt", "closed": "canceled"},
        {**task, "id": "009", "kind": "poem"},
    ]
    rn_files.write_json(made.closed, {"tasks": [task, *others]})
    given = call(made, "make", "guide", "readme", words="案内: 使い方を伝えるため")
    scratch = f"Scratch: {scratch_of(made, 'guide')}\n"
    assert given == (0, f"{scratch}Best practice: {own}\n", "")
    call(made, "done", "guide")
    decided = {"decisions": ["Print in yen."]}
    assert call(made, "aim", words=json.dumps(decided))[0] == 0
    line = call(made, "start", "inspector")[1]
    kinds = f"Best practice: {practice_of('code')}; Best practice: {own}"
    assert f"; Steering: {made.steering}; {kinds}; Findings: " in line


def test_a_start_refused_leaves_no_task_begun(made: WorkPlace) -> None:
    """Given the walkthrough's steering, whose command can start.
    When the command is started with an id that no task has.
    Then it gives 1, and the command has no folder, which would count as begun."""
    steering(made, rn_files.steering())
    code, _, err = call(made, "start", rn_files.COMMAND_ID, "009")
    assert (code, "no task has the id" in err) == (1, True)
    assert not os.path.exists(os.path.join(made.tasks, rn_files.COMMAND_ID))


def test_parts_started_at_once_start_all_or_none_those_that_plan_first(made: WorkPlace) -> None:
    """Given the walkthrough's steering with a fact that waits for a plan.
    When a decomposer is started with an id that no task has, then the guide with a decomposer named
    after it.
    Then the first is refused with the steering as it was, and the second starts the decomposer,
    then the guide, as a part marked as running that the answer doesn't name would never start."""
    value = {**rn_files.steering(), "facts": ["A fact."]}
    steering(made, value)
    code, out, err = call(made, "start", "decomposer", "009")
    assert (code, out, "no task has the id" in err, rn_files.held_steering(made)) == (
        1,
        "",
        True,
        value,
    )
    code, out, _ = call(made, "start", rn_files.GUIDE_ID, "decomposer")
    folder = os.path.join(made.tasks, rn_files.GUIDE_ID, "01-content")
    want = f"{line_of('decomposer', os.path.dirname(made.plan))}{line_of('generator', folder)}"
    assert (code, out) == (0, want)


def test_what_the_way_tries_first_is_due_until_it_begins_and_shows_as_construction(
    made: WorkPlace,
) -> None:
    """Given a work whose way is proposed, with nothing planned.
    When it's asked what's due, before and after the orchestrator begins to make the first try.
    Then the first try is due beside the design at first and no more once it's begun, and the
    user sees it go on, in the construction, as what the way tries first is known as soon as the
    way is."""
    way = {"what": "まず一枚だけ印刷する。", "why": "規則に合うかがまだ分からないため。"}
    aim = {**rn_files.aim(), "flow": {"language": "ja", "way": way}}
    aim["purpose"] = {"what": "任せたい。", "why": "待っているため。"}
    assert call(made, "aim", words=json.dumps(aim))[0] == 0
    first = f"first\t{way['what']}\n"
    assert call(made, "due")[1].startswith(f"{first}start\tarchitect\n")
    assert call(made, "make", "draft", "code", words="一枚の下書き: 早く確かめるため")[0] == 0
    assert first not in call(made, "due")[1]
    said = call(made, "say")[1]
    assert "› **[構築]** ›" in said.splitlines()[0]
    assert "- 一枚の下書き: 早く確かめるため" in said
    assert call(made, "make", "draft", "code", words="2回目の下書き: 1回目は字が欠けたため")[0] == 0
    said = call(made, "say")[1]
    assert ("› **[構築]** ›" in said, "- 2回目の下書き: 1回目は字が欠けたため" in said) == (
        True,
        True,
    )
    assert "早く確かめるため" not in said


def test_the_message_tells_what_the_record_may_lack_before_it_is_said(made: WorkPlace) -> None:
    """Given a work with nothing asked, where a draft of the orchestrator's own runs.
    When `steering say` is given nothing, then a question, then nothing again.
    Then it's told to put in what waits for an answer only while nothing is asked, and each time to
    say anew what the draft is for where that has changed."""
    steering(made, rn_files.steering())
    assert call(made, "make", "draft", "code", words="一枚の下書き: 早く確かめるため")[0] == 0
    told = [call(made, "say", words=words)[2] for words in ("", "円で印刷しますか?", "")]
    assert ["nothing waits for an answer" in each for each in told] == [True, False, False]
    assert all("It gives draft as said when last named" in each for each in told)


def test_tasks_the_orchestrator_makes_show_in_their_phase_and_close_with_no_plan(
    made: WorkPlace,
) -> None:
    """Given the walkthrough's steering in the construction.
    When the orchestrator makes the command by itself and says it's done.
    Then the task runs with no role to start, then closes as completed, with no decomposer due, and
    what waited for it can start."""
    steering(made, rn_files.steering())
    scratch = f"Scratch: {scratch_of(made, rn_files.COMMAND_ID)}\n"
    code = f"Best practice: {practice_of('code')}\n"
    assert call(made, "make", rn_files.COMMAND_ID) == (0, scratch + code, "")
    assert rn_files.held_steering(made)["running"] == [
        {"part": rn_files.COMMAND_ID, "role": "orchestrator"}
    ]
    code, _, err = call(made, "make", rn_files.COMMAND_ID)
    assert (code, "runs already" in err) == (1, True)
    assert call(made, "done", rn_files.COMMAND_ID) == (0, LEARNED + GUIDE_DUE, "")
    assert [each["id"] for each in rn_files.held_steering(made)["tasks"]] == [rn_files.GUIDE_ID]
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert [(each["id"], each["closed"]) for each in closed] == [(rn_files.COMMAND_ID, "completed")]


def test_a_result_weighed_as_enough_closes_its_task_and_frees_the_next_at_once(
    made: WorkPlace,
) -> None:
    """Given a command waiting on the weighing of what 01-content's evaluator found, and the guide,
    which waits for it.
    When the orchestrator weighs it as completed.
    Then the command closes with no decomposer due, and the guide can start."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": rn_files.MADE, "evaluator": rn_files.MORE})
    assert call(made, "weigh", rn_files.COMMAND_ID, "completed") == (0, GUIDE_DUE, "")
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert [(each["id"], each["closed"]) for each in closed] == [(rn_files.COMMAND_ID, "completed")]


@pytest.mark.parametrize("out", [False, True], ids=["no-plan-out", "plan-out"])
def test_a_result_weighed_as_short_goes_to_its_mend_at_once(made: WorkPlace, out: bool) -> None:
    """Given a command waiting on the weighing of what 01-content's evaluator found, with a plan
    out or none.
    When the orchestrator gives it to a fixer.
    Then its fixer is due, and a plan out, whose decomposer doesn't know, is told apart by the
    task's mark, which goes as the next decomposer starts."""
    at(made, next="orchestrator", entry="01-content", evaluated=1)
    round_holding(made, {"generator": rn_files.MADE, "evaluator": rn_files.MORE})
    if out:
        running = [{"part": "decomposer"}]
        steering(
            made, {**rn_files.held_steering(made), "asked": ["The page is A4."], "running": running}
        )
    code, due, _ = call(made, "weigh", rn_files.COMMAND_ID, "fixer")
    assert (code, f"start\t{rn_files.COMMAND_ID}\tfixer\t" in due) == (0, True)
    want = {**rn_files.tasks()[0], "evaluated": 1, "next": "fixer"}
    assert command_of(made) == ({**want, "moved": True} if out else want)
    if out:
        assert call(made, "done", "decomposer")[0] == 0
        assert call(made, "start", "decomposer")[0] == 0
        assert command_of(made) == want


@pytest.mark.parametrize(
    ("task", "says", "runs", "why"),
    [
        ("009", "completed", False, "no task has the id '009'"),
        (rn_files.COMMAND_ID, "completed", True, "'s role runs still"),
        (rn_files.COMMAND_ID, "completed", False, "has made nothing to complete"),
        (rn_files.COMMAND_ID, "nobody", False, "starts at the nobody"),
    ],
    ids=["no-task", "runs", "no-result", "no-role"],
)
def test_a_weighing_that_can_not_be_taken_is_refused_and_changes_nothing(
    made: WorkPlace, task: str, says: str, runs: bool, why: str
) -> None:
    """Given a command with no result, whose role runs or not.
    When a task that isn't there, one whose role runs, or one with nothing made is weighed, or is
    given to a role that rn lacks.
    Then it gives 1 saying why, and changes nothing."""
    run_now = {"running": [{"part": rn_files.COMMAND_ID, "role": "generator"}]} if runs else {}
    steering(made, {**rn_files.steering(), **run_now})
    code, _, err = call(made, "weigh", task, says)
    assert (code, why in err, unchanged(made)) == (1, True, True)


def test_a_task_left_coarse_is_divided_once_what_it_waits_for_is_made(made: WorkPlace) -> None:
    """Given the walkthrough's steering whose guide waits for the command and is left coarse.
    When the orchestrator makes the command, and once the decomposer that it's then due has it, the
    guide is started.
    Then the user reads that the count isn't the whole, the decomposer is due once the command is
    done, the guide waits for its division, and its start is refused."""
    value = rn_files.steering()
    need = {"what": "the command", "task": rn_files.COMMAND_ID}
    guide = next(each for each in value["tasks"] if each["id"] == rn_files.GUIDE_ID)
    guide.update(coarse=True, needs=[need])
    steering(made, value)
    call(made, "make", rn_files.COMMAND_ID)
    assert "4件" in call(made, "say")[1].split("**残り:**")[1]
    assert "増える見込み" in call(made, "say")[1]
    due = call(made, "done", rn_files.COMMAND_ID)[1].removeprefix(LEARNED)
    assert due == f"start\tdecomposer\nwaits\t{rn_files.GUIDE_ID}\tits division\n"
    code, _, err = call(made, "start", rn_files.GUIDE_ID)
    assert (code, "isn't divided yet" in err) == (1, True)


@pytest.mark.parametrize(
    ("argv", "words", "says"),
    [
        (("aside", "001"), "調査: 作り直さないため", "001 is a part of rn's own"),
        (("aside", "acceptance-tester"), "調査: 作り直さないため", "a part of rn's own"),
        (("aside", "search"), "調査", "the user would see nothing"),
        (("make", "002", "draft"), "", "the ids of tasks alone, or one part"),
        (("make", "draft"), "下書き: 早く確かめるため", "then the kind of what it makes"),
        (
            ("make", "draft", "poem"),
            "下書き: 早く確かめるため",
            "no best practice of the kind 'poem'",
        ),
        (("done", "inspector"), "", "no part 'inspector' runs; name one that does: none"),
    ],
    ids=[
        "a-task",
        "a-role",
        "no-purpose-of-it",
        "a-task-and-a-part",
        "no-kind",
        "an-unknown-kind",
        "not-running",
    ],
)
def test_a_part_that_can_not_run_or_end_is_refused_and_changes_nothing(
    made: WorkPlace, argv: tuple[str, ...], words: str, says: str
) -> None:
    """Given the walkthrough's steering with nothing running.
    When a task's id or a role of rn's is put aside, or a part with no words for what it's for, a
    task and a part of the orchestrator's own are made at once, a part of its own is made with no
    kind or one that rn doesn't have, or a part that doesn't run is said done.
    Then it gives 1 saying why, and changes nothing."""
    steering(made, rn_files.steering())
    code, _, err = call(made, *argv, words=words)
    assert (code, says in err, unchanged(made)) == (1, True, True)


@pytest.mark.parametrize("words", ["", "Add a second page."], ids=["no-words", "a-fact"])
def test_no_second_decomposer_or_architect_starts_while_one_runs(
    made: WorkPlace, words: str
) -> None:
    """Given the walkthrough's steering with a purpose, its decomposer and its architect started.
    When each is started again, with nothing new or a fact.
    Then each is refused, and each still runs once."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    asks(made, "A fact.")
    redesigns(made, "Print in yen.")
    again = [redesigns(made, words), asks(made, words)]
    assert [(code, "runs already" in err) for code, _, err in again] == [(1, True)] * 2
    assert runs(made) == ["decomposer", "architect"]


def test_each_role_that_ends_runs_no_longer(made: WorkPlace) -> None:
    """Given a work whose command's generator, guide's generator, decomposer, and architect run.
    When the command's generator ends, the architect ends on its design, and the decomposer ends on
    a plan that leaves the guide out.
    Then nothing runs."""
    steering(made, {**rn_files.steering(), "purpose": rn_files.PURPOSE})
    call(made, "start", rn_files.COMMAND_ID)
    call(made, "start", rn_files.GUIDE_ID)
    asks(made, "A fact.")
    redesigns(made, "Print in yen.")
    result = os.path.join(rounds_of(made), "01-content", "generator.json")
    rn_files.write_json(result, rn_files.MADE)
    given = {"agent_type": "rn:generator", "last_assistant_message": result}
    assert role_main(["ended"], json.dumps(given), rn_files.RN)[0] == 0
    assert runs(made) == ["002", "decomposer", "architect"]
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
    assert rn_files.held_steering(made)["flow"]["words"] == given
    japanese = {"decisions": [], "flow": rn_files.told_flow()}
    assert call(made, "aim", words=json.dumps(japanese))[0] == 0
    flow = rn_files.held_steering(made)["flow"]
    assert (flow["language"], "words" in flow) == ("ja", False)


def test_a_search_that_a_stop_cut_off_is_due_until_it_starts_again(made: WorkPlace) -> None:
    """Given a work in its inspection, whose acceptance-tester and a search run.
    When the work stops, and the search is then started again.
    Then the stop leaves both due, and the search's start leaves the inspection due alone."""
    steering(made, rn_files.flowing([], rn_files.standing_at("inspection")))
    call(made, "start", "acceptance-tester")
    aside(made, "search", "調査: 作り直さないため")
    assert call(made, "stop") == (0, f"{INSPECT}cut-off\tsearch\t調査\n", "")
    aside(made, "search", "調査: 作り直さないため")
    assert call(made, "due") == (0, INSPECT, "")


def test_a_request_waits_for_the_architect_until_the_purpose_is_confirmed(made: WorkPlace) -> None:
    """Given a work with no purpose yet.
    When the request is given for the architect.
    Then it's kept, and no architect starts or is due."""
    value = rn_files.steering()
    value.pop("purpose", None)
    steering(made, value)
    code, out, err = call(made, "design", words="Print in yen.")
    assert (code, "architect" in out, err) == (0, False, "")
    assert rn_files.held_steering(made)["redesign"] == {"facts": ["Print in yen."]}
