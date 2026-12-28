from __future__ import annotations

from typing import Any

import pytest
import rn_files
from steering.older import closed, read


def judge(stage: str) -> str:
    return (
        f"their judgment of what the work made in its {stage}, which rn handed to them before this"
        " version and which they haven't given yet; the work's folder, commits, and pull request"
        " show what that was"
    )


def course(at: str | None, word: str | None = None) -> dict[str, Any]:
    return rn_files.standing_at(at, word, rn_files.OLDER_COURSE, "en")


def as_read(ids: tuple[str, ...], flow: dict[str, Any]) -> dict[str, Any]:
    tasks_naming_no_needs = [
        {k: v for k, v in each.items() if k not in ("needs", "name", "for")}
        for each in rn_files.tasks(ids)
    ]
    return {**rn_files.aim(), "tasks": tasks_naming_no_needs, "flow": flow, "rn": rn_files.VERSION}


@pytest.mark.parametrize(
    ("ids", "stage", "flow"),
    [
        (rn_files.IDS, None, course("construction")),
        ((), None, course("inspection")),
        ((), "trying", course("inspection")),
        ((), "enough", course("inspection")),
        ((), "inspected", course(None)),
        ((rn_files.COMMAND_ID,), "trying", course("construction")),
    ],
    ids=[
        "tasks-left",
        "its-hand-over-due",
        "in-the-users-hands",
        "enough",
        "inspected",
        "a-mend-in-the-users-hands",
    ],
)
def test_an_older_rns_work_reads_into_its_course_where_its_facts_put_it(
    ids: tuple[str, ...], stage: str | None, flow: dict[str, Any]
) -> None:
    """Given a steering that an older rn wrote with no flow, with tasks left or none, its target
    before its hand-over, in the user's hands, enough, or inspected.
    When it's read.
    Then it holds the course of the inception, given, then the construction and the inspection,
    in English, standing in the construction where tasks are left, in the inspection where none
    is, and at the end where it was inspected, each task in the construction, and no stage on the
    target, and only what was in the user's hands still awaits their judgment, as the older rn
    made each task before the rest."""
    awaited = {"awaited": [judge("making")]} if stage == "trying" else {}
    assert read(rn_files.older(ids, stage)) == {**as_read(ids, flow), **awaited}


def test_a_stage_on_a_solution_that_is_no_longer_the_target_goes() -> None:
    """Given a steering that an older rn wrote with no flow, its first target inspected and no
    longer aimed at, and a new target on the rules before its hand-over.
    When it's read.
    Then no solution holds a stage, and the work stands in the inspection, as no task is left."""
    value = rn_files.older((), "inspected", target=False)
    new = {"solution": "The command checks each rule.", "target": True, "assumptions": ["x"]}
    value["ost"]["opportunities"][1]["children"] = [{"opportunity": "x", "solutions": [new]}]
    found = read(value)
    assert rn_files.target_of(found) == rn_files.target_of({"ost": rn_files.ost(target=False)})
    assert found["flow"] == course("inspection")


@pytest.mark.parametrize(
    "value",
    [
        rn_files.older(target=False),
        {**rn_files.older(), "ost": {"target": "O1"}},
    ],
    ids=["no-target", "an-earlier-tree"],
)
def test_an_older_rns_work_whose_facts_dont_settle_its_course_is_left_to_the_schema(
    value: dict[str, Any],
) -> None:
    """Given a steering with no flow and no one target, or a tree of an earlier form.
    When it's read.
    Then it stays as it was, with no flow, so that the schema's check names it for the
    orchestrator to bring into this rn's form."""
    assert read(value) == value


def test_a_steering_with_a_flow_keeps_it() -> None:
    """Given a steering that this rn wrote, standing in the architecture.
    When it's read.
    Then it stays as it was."""
    value = rn_files.flowing([], rn_files.standing_at("architecture"))
    assert read(value) == value


@pytest.mark.parametrize("word", ["awaited", "handed", "given"])
def test_only_a_word_that_an_older_rn_asked_the_user_for_is_still_awaited(word: str) -> None:
    """Given a steering of an older rn, standing in development and tests, whose requirements and
    development and tests each hold a word of the user's, under its stage names.
    When it's read.
    Then each stage is a phase of its name now, the requirements the architecture, neither of the
    two holds a word, the inception and the inspection keep theirs, the language is Japanese, and
    the user's judgment is still awaited only where the older rn had handed them what to judge."""
    then = rn_files.older_flow(
        "development-and-tests",
        [
            {"stage": "hearing", "word": "given"},
            {"stage": "requirements", "word": "given"},
            {"stage": "development-and-tests", "word": word},
            {"stage": "refactoring"},
            {"stage": "inspection", "word": "awaited"},
        ],
    )
    now = rn_files.standing_at("construction", language="ja")
    awaited = {"awaited": [judge("development-and-tests")]} if word == "handed" else {}
    assert read(rn_files.flowing([], then)) == {**rn_files.flowing([], now), **awaited}


def test_what_an_older_rns_tasks_waited_for_from_no_task_is_still_awaited() -> None:
    """Given a steering of an older rn with two tasks that wait for the user's word on a trial, one
    of which waits for the other too.
    When it's read.
    Then it awaits that word once, with both tasks named, and nothing of what a task gives."""
    word = {"what": "the user's word on the trial"}
    first, second = rn_files.tasks((rn_files.COMMAND_ID, rn_files.GUIDE_ID))
    first["needs"] = [word]
    second["needs"] = [word, {"what": "the command", "task": rn_files.COMMAND_ID}]
    stages = [{"stage": "hearing", "word": "given"}, {"stage": "inspection", "word": "awaited"}]
    then = rn_files.flowing([first, second], rn_files.older_flow("inspection", stages))
    ids = f"{rn_files.COMMAND_ID}, {rn_files.GUIDE_ID}"
    said = f"{word['what']}, which task {ids} has waited for since before this version"
    assert read(then)["awaited"] == [said]


def test_an_older_rns_requirements_beside_a_design_are_read_as_one_architecture_stage() -> None:
    """Given a steering of an older rn, standing in its requirements, which keep a prototype,
    before its design, with a task of each.
    When it's read.
    Then it holds one architecture phase, where it stands, and both tasks in it."""
    tasks = [rn_files.ARCHITECTURE, rn_files.SOFTWARE_DESIGN]
    older = [{k: v for k, v in each.items() if k != "phase"} for each in tasks]
    stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "requirements", "prototype": True},
        {"stage": "design"},
        {"stage": "inspection", "word": "awaited"},
    ]
    then = rn_files.flowing(
        [{**older[0], "stage": "requirements"}, {**older[1], "stage": "design"}],
        rn_files.older_flow("requirements", stages),
    )
    now = [
        {"phase": "inception", "word": "given"},
        {"phase": "architecture"},
        {"phase": "inspection", "word": "awaited"},
    ]
    flow = rn_files.held_flow(now, "architecture", "ja")
    assert read(then) == rn_files.flowing(tasks, flow)


@pytest.mark.parametrize(
    ("flow", "read_as"),
    [(1, 1), ({"stages": 1}, {"stages": 1}), ({"stages": [1]}, {"phases": [1]})],
    ids=["no-object", "stages-of-no-list", "a-stage-of-no-object"],
)
def test_a_flow_of_another_form_is_left_to_the_schema(flow: Any, read_as: Any) -> None:
    """Given a steering whose flow is no object, or whose stages are no list or hold no object.
    When it's read.
    Then what isn't a stage stays as it was, so that the schema's check names it."""
    held = rn_files.flowing([], rn_files.standing_at("architecture"))
    assert read({**held, "flow": flow}) == {**held, "flow": read_as}


@pytest.mark.parametrize("value", [[], {"tasks": {}}], ids=["a-list", "tasks-of-no-list"])
def test_a_value_of_another_form_is_left_to_the_schema(value: Any) -> None:
    """Given a list, or an object whose tasks are no list.
    When it's read as a steering.
    Then it stays as it was."""
    assert read(value) == value


def test_a_weighing_that_an_older_rn_wrote_is_read_as_the_orchestrators() -> None:
    """Given closed tasks whose one closed with next weigh, as an older rn wrote it, and one that
    isn't an object.
    When they're read.
    Then the first's next is orchestrator, and the other stays as it was."""
    value = {"tasks": [{**rn_files.tasks()[0], "next": "weigh", "closed": "canceled"}, 1]}
    assert closed(value) == {
        "tasks": [{**rn_files.tasks()[0], "next": "orchestrator", "closed": "canceled"}, 1]
    }


def test_a_task_out_of_any_form_is_left_to_the_schema() -> None:
    """Given a steering that an older rn wrote with no flow, whose one task isn't an object.
    When it's read.
    Then the task stays as it was, in the course standing in the construction, so that the
    schema's check names it."""
    value = {**rn_files.older(()), "tasks": [1]}
    assert read(value) == {**as_read((), course("construction")), "tasks": [1]}


@pytest.mark.parametrize(
    ("names", "language"),
    [({"hearing": "ヒアリング"}, "ja"), ({"hearing": "hearing"}, "en")],
    ids=["kana", "none"],
)
def test_an_older_rns_names_give_the_works_language(names: dict[str, str], language: str) -> None:
    """Given an older rn's flow whose stages' names hold kana, or none.
    When it's read.
    Then it holds the language, Japanese or English, in the names' place."""
    stages = [{"stage": "hearing", "word": "awaited"}]
    then = {"stages": stages, "names": names, "at": "hearing"}
    now = rn_files.held_flow(rn_files.INCEPTION_OPEN, "inception", language)
    assert read(rn_files.flowing([], then)) == rn_files.flowing([], now)


def test_an_older_rns_task_of_the_tests_of_code_is_read_as_code() -> None:
    """Given a steering that an older rn wrote with a flow, whose task is of the kind
    test-implementation.
    When it's read.
    Then the task is of the kind code."""
    task = {**rn_files.tasks()[0], "kind": "test-implementation"}
    value = {**rn_files.steering(), "tasks": [task]}
    assert read(value)["tasks"] == [{**task, "kind": "code"}]
