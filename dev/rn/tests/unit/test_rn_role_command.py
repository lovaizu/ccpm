from __future__ import annotations

import json
import os
import threading
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace, temporary
from repo_files import git, write_files
from role.command import USAGE, main
from steering import command as steering

NAME = "20261126-invoice-from-statement"
MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {"result": "evaluated", "good": [], "more": [{"condition": "N1", "good_when": "x"}]}
HYPOTHESIS = {
    "hypothesis": "The accountant can't tell which statement file to give.",
    "if_served": "They print the invoice at the first try.",
    "pinpoint": "Run the command with no file, and read what it says.",
}
PLAYED = {"result": "played", "experience": ["I ran the command."], "hypotheses": [HYPOTHESIS]}
UNDOUBTED = {**PLAYED, "hypotheses": []}


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    return rn_files.work_with_origin(str(tmp_path), NAME)


def top(work: WorkPlace) -> str:
    return os.path.join(os.path.dirname(work.worktree), "accounting")


def result(work: WorkPlace, role: str, task: str = rn_files.COMMAND_ID) -> str:
    return os.path.join(work.tasks, task, "01-content", f"{role}.json")


def played_and_evaluated(
    work: WorkPlace, found: dict[str, Any], task: str = rn_files.COMMAND_ID
) -> str:
    rn_files.write_json(result(work, "play", task), PLAYED)
    rn_files.write_json(result(work, "evaluator", task), found)
    return result(work, "evaluator", task)


def ended(agent: str, said: str) -> tuple[int, str, str]:
    given = json.dumps(
        {
            "session_id": "abc123",
            "cwd": "/",
            "hook_event_name": "SubagentStop",
            "stop_hook_active": False,
            "agent_id": "a1",
            "agent_type": agent,
            "agent_transcript_path": "/t/a1.jsonl",
            "last_assistant_message": said,
        }
    )
    return main(["ended"], given, rn_files.RN)


def nexts(work: WorkPlace) -> list[str]:
    with open(work.steering, encoding="utf-8") as f:
        return [each.get("next", "generator") for each in json.load(f)["tasks"]]


def named(path: str) -> str:
    return f"made\n`{path}`\n"


def test_an_agent_that_isnt_rns_is_left_alone(made: WorkPlace) -> None:
    """Given the work whose worktree holds a change.
    When an agent that isn't one of rn's ends.
    Then it gives 0, and commits nothing."""
    write_files(made.worktree, {rn_files.COMMAND: "print('invoice')\n"})
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("Explore", "done") == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


@pytest.mark.parametrize("agent", ["dog:evaluator", "evaluator"])
def test_an_agent_named_like_one_of_rns_roles_is_left_alone(made: WorkPlace, agent: str) -> None:
    """Given the work whose worktree holds a change.
    When another plugin's agent, or the user's own, named like one of rn's roles ends.
    Then it gives 0, and commits nothing, as it ends as its own plugin says."""
    write_files(made.worktree, {rn_files.COMMAND: "print('invoice')\n"})
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended(agent, "done") == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


def test_a_roles_result_moves_its_task_on_in_the_steering(made: WorkPlace) -> None:
    """Given a steering whose command works in 01-content, and the generator's result made there.
    When the generator ends, naming its result last.
    Then the steering has the command's evaluator next, not committed, as the orchestrator
    commits, and no task is closed."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"][0]["next"] == "evaluator"
    assert git(made.worktree, "log", "--format=%s") == "accounting\n"
    assert not os.path.exists(made.closed)


def test_a_task_that_ends_is_completed_into_the_closed_tasks(made: WorkPlace) -> None:
    """Given a steering whose command, with no refactoring to take, waits on its evaluator in
    01-content, and the evaluator's result with nothing more to mend there.
    When the evaluator ends.
    Then the steering holds the guide alone, and closed.json holds the command, completed."""
    value = rn_files.steering()
    del value["tasks"][0]["refactor"]
    value["tasks"][0].update(next="evaluator", entry="01-content")
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    played_and_evaluated(made, GOOD)
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"] == rn_files.tasks((rn_files.GUIDE_ID,))
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert [(each["id"], each["closed"], each["evaluated"]) for each in closed] == [
        (rn_files.COMMAND_ID, "completed", 1)
    ]


def test_a_weighing_that_an_older_rn_wrote_is_read_as_the_orchestrators(made: WorkPlace) -> None:
    """Given a steering whose command waits on next weigh, as an older rn wrote the
    orchestrator's weighing, and whose guide works in 01-content, its generator's result made.
    When the generator ends.
    Then the steering has the guide's evaluator next, and the command's next as orchestrator."""
    value = rn_files.steering()
    value["tasks"][0].update(next="weigh", entry="01-content")
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator", rn_files.GUIDE_ID), MADE)
    said = named(result(made, "generator", rn_files.GUIDE_ID))
    assert ended("rn:generator", said) == (0, "", "")
    assert nexts(made) == ["orchestrator", "evaluator"]


def working(work: WorkPlace, **fields: Any) -> dict[str, Any]:
    value = rn_files.steering()
    value["tasks"][0].update({"entry": "01-content", **fields})
    rn_files.write_json(work.steering, value)
    return value


def test_a_role_that_ends_again_before_a_plan_changes_nothing(made: WorkPlace) -> None:
    """Given a steering whose command waits on its evaluator in 01-content, the generator's result
    there, and the generator ended once.
    When the generator ends again.
    Then it gives 0, and changes nothing in the steering."""
    working(made, next="evaluator")
    rn_files.write_json(result(made, "generator"), MADE)
    said = named(result(made, "generator"))
    assert ended("rn:generator", said) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        first = json.load(f)
    assert ended("rn:generator", said) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == first


def test_a_roles_result_asks_for_no_plan(made: WorkPlace) -> None:
    """Given a steering whose command works in 01-content, and the generator's result made there.
    When the generator ends.
    Then no fact waits for a plan, as the result leaves the division as it was."""
    working(made)
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert "facts" not in json.load(f)


def test_what_a_generator_makes_on_the_answer_to_its_point_counts(made: WorkPlace) -> None:
    """Given a command whose generator's point in 01-content waits on the orchestrator.
    When the generator, given the answer, ends with its result made.
    Then the command has its evaluator next."""
    working(made)
    rn_files.write_json(result(made, "generator"), POINT)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    assert nexts(made)[0] == "orchestrator"
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    assert nexts(made)[0] == "evaluator"


def test_a_round_whose_evaluator_ends_twice_counts_once(made: WorkPlace) -> None:
    """Given a command that waits on its evaluator in 01-content, with findings.
    When the evaluator ends twice.
    Then the command waits on the orchestrator, one Round evaluated."""
    working(made, next="evaluator")
    rn_files.write_json(result(made, "generator"), MADE)
    played_and_evaluated(made, MORE)
    said = named(result(made, "evaluator"))
    assert [ended("rn:evaluator", said) for _ in range(2)] == [(0, "", "")] * 2
    with open(made.steering, encoding="utf-8") as f:
        command = json.load(f)["tasks"][0]
    assert (command["next"], command["evaluated"]) == ("orchestrator", 1)


def planned(work: WorkPlace, *tasks: dict[str, Any]) -> None:
    rn_files.write_json(work.plan, rn_files.plan(list(tasks)))
    assert ended("rn:decomposer", work.plan) == (0, "", "")


@pytest.mark.parametrize("ends_first", [False, True], ids=["runs-still", "ended-before-the-plan"])
def test_a_plan_made_before_a_task_went_on_leaves_it_where_it_is(
    made: WorkPlace, ends_first: bool
) -> None:
    """Given a command whose evaluator runs in 01-content while a plan is out.
    When a plan that names its generator next, as it stood before, is taken before or after the
    evaluator ends with findings.
    Then the findings wait on the orchestrator in 01-content, and nothing says a plan was out, as
    the plan's next would throw away what the role made since."""
    value = working(made, next="evaluator")
    run = [{"part": rn_files.COMMAND_ID, "role": "evaluator"}, {"part": "decomposer"}]
    rn_files.write_json(made.steering, {**value, "asked": ["The page is A4."], "running": run})
    rn_files.write_json(result(made, "generator"), MADE)
    played_and_evaluated(made, MORE)
    command, guide = rn_files.tasks()

    def evaluator_ends() -> None:
        assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")

    if ends_first:
        evaluator_ends()
    planned(made, {**command, "next": "generator"}, guide)
    if not ends_first:
        evaluator_ends()
    with open(made.steering, encoding="utf-8") as f:
        now = json.load(f)["tasks"][0]
    want = {"next": "orchestrator", "entry": "01-content", "evaluated": 1}
    assert now == {**command, **want}


def test_a_result_counts_after_a_plan_that_copied_its_tasks_next(made: WorkPlace) -> None:
    """Given a command whose generator runs in 01-content, and a plan, taken meanwhile, that
    copied the command's next, generator, from the steering and added a task.
    When the generator ends, its result made.
    Then it gives 0, and the command has its evaluator next."""
    working(made, next="generator")
    os.makedirs(os.path.dirname(result(made, "generator")))
    command, guide = rn_files.tasks()
    planned(made, {**command, "next": "generator"}, guide, rn_files.TASKS[0])
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    assert nexts(made)[0] == "evaluator"


GO_ON = (
    " To go on from what the role left in the worktree, say by `steering weigh` who takes task 001"
    " next, or that it's completed where what was made holds."
)


@pytest.mark.parametrize(
    ("fields", "results", "why"),
    [
        (
            {"entry": "02-content"},
            {"generator": MADE},
            "the task has let go of 01-content.",
        ),
        (
            {"next": "orchestrator", "evaluated": 1},
            {"generator": MADE, "evaluator": MORE},
            "01-content already holds the evaluator's later result.",
        ),
    ],
    ids=["let-go", "later-result"],
)
def test_a_result_not_taken_keeps_the_role_going_until_its_reply_says_so(
    made: WorkPlace, fields: dict[str, Any], results: dict[str, Any], why: str
) -> None:
    """Given a command that has let go of 01-content, or whose evaluator gave its result there after
    its generator's.
    When 01-content's generator ends, then ends again, its reply carrying the steering's words
    broken over lines.
    Then the first end gives 2 with the words, why, and the aim that goes on, and the second gives
    0, with the steering as it was, as the reply alone reaches the orchestrator: Claude Code hands
    what this hook says to the role that ends."""
    value = working(made, **fields)
    for role, given in results.items():
        rn_files.write_json(result(made, role), given)
        if role == "evaluator":
            rn_files.write_json(result(made, "play"), PLAYED)
    path = result(made, "generator")
    words = (
        "The steering didn't take the generator's result in 01-content of task 001, as"
        f" {why}{GO_ON}"
    )
    assert ended("rn:generator", named(path)) == (
        2,
        "",
        (
            "role: reply once more with the next line as it stands, as only your reply brings it to"
            f" the orchestrator. End that reply with {path} alone on its last line.\n{words}\n"
        ),
    )
    broken = words.replace(", as ", ", as\n")
    assert ended("rn:generator", f"{broken}\n{named(path)}") == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


@pytest.mark.parametrize(("runs", "left"), [("generator", False), ("evaluator", True)])
def test_a_role_whose_result_isnt_taken_runs_no_more(
    made: WorkPlace, runs: str, left: bool
) -> None:
    """Given a command that has let go of 01-content, and the record of the role that runs for it,
    01-content's generator or the evaluator that came after.
    When 01-content's generator ends.
    Then the record holds the evaluator's run alone."""
    value = working(made, entry="02-content")
    run = [{"part": rn_files.COMMAND_ID, "role": runs}]
    rn_files.write_json(made.steering, {**value, "running": run})
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator")))[0] == 2
    with open(made.steering, encoding="utf-8") as f:
        assert ("running" in json.load(f)) is left


def test_a_role_whose_task_closed_ends_on_its_reply_alone(made: WorkPlace) -> None:
    """Given a command that a plan left out while its generator ran in 01-content, and a result
    that the generator wrote there after, out of its form.
    When the generator ends, then ends again, its reply carrying the steering's words.
    Then the first end gives 2 with the words and asks for what it made in the reply, and no
    result file, the second gives 0, and nothing of the command's Rounds is left."""
    working(made, next="generator")
    planned(made, rn_files.tasks()[1])
    path = result(made, "generator")
    rn_files.write_json(path, {})
    words = (
        "The steering didn't take the generator's result in 01-content of task 001, as the task"
        " has closed as canceled. Where the work still needs what the role made, found, or asks,"
        " give that by `steering plan`, for the decomposer to give it a new task."
    )
    assert ended("rn:generator", named(path)) == (
        2,
        "",
        (
            "role: reply once more with the next line as it stands, as only your reply brings it to"
            " the orchestrator. Beside it, say what you made, found, or ask, and write no result"
            " file, as the closed task keeps none. End that reply with"
            f" {path} alone on its last line.\n"
            f"{words}\n"
        ),
    )
    assert not os.path.exists(os.path.join(made.tasks, rn_files.COMMAND_ID))
    assert ended("rn:generator", f"I made the command.\n{words}\n{named(path)}") == (0, "", "")


def test_the_work_before_its_first_aim_keeps_nothing(made: WorkPlace) -> None:
    """Given the work with no steering yet, and a generator's result in it.
    When the generator ends.
    Then it gives 0, and commits nothing, as the orchestrator's first aim makes the steering."""
    rn_files.write_json(result(made, "generator"), MADE)
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


@pytest.mark.parametrize(
    "said",
    [
        "",
        "done",
        "relative",
        "missing",
        "another-role",
        "outside-tasks",
        "beside-tasks",
        "outside-work",
    ],
)
def test_a_reply_that_names_no_result_keeps_the_role_going(
    made: WorkPlace, tmp_path: Any, said: str
) -> None:
    """Given the work with its steering, and a generator's result in it.
    When the generator ends with no words, with words but no path last, or naming last a relative
    path, a result that isn't there, another role's result, a file of its name outside the
    task's Rounds, one in a folder of the work beside its tasks, or one outside rn's work.
    Then it gives 2 saying to end the reply with its result's path, and the steering stays."""
    rn_files.write_json(made.steering, rn_files.steering())
    rn_files.write_json(result(made, "generator"), MADE)
    played_and_evaluated(made, GOOD)
    rn_files.write_json(os.path.join(made.folder, "generator.json"), MADE)
    stray = os.path.join(str(tmp_path), "tasks", "001", "01-content", "generator.json")
    rn_files.write_json(stray, MADE)
    beside = os.path.join(made.folder, "old", "001", "01-content", "generator.json")
    rn_files.write_json(beside, MADE)
    reply = {
        "": "",
        "done": "done",
        "relative": named(os.path.relpath(result(made, "generator"))),
        "missing": named(result(made, "generator", rn_files.GUIDE_ID)),
        "another-role": named(result(made, "evaluator")),
        "outside-tasks": named(os.path.join(made.folder, "generator.json")),
        "beside-tasks": named(beside),
        "outside-work": named(stray),
    }[said]
    code, _, err = ended("rn:generator", reply)
    assert (code, "absolute path of the generator.json" in err) == (2, True)
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == rn_files.steering()


@pytest.mark.parametrize(
    ("text", "says"),
    [
        ('{"result": "x"}', "generator-round.schema.json"),
        ("{", "the generator's result isn't JSON"),
    ],
    ids=["schema", "not-json"],
)
def test_a_result_out_of_its_schema_keeps_the_role_going(
    made: WorkPlace, text: str, says: str
) -> None:
    """Given the work whose Round's result leaves its schema or isn't JSON.
    When the role ends, naming it.
    Then it gives 2 naming the place, so that the role goes on, and commits nothing."""
    target = result(made, "generator")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as f:
        f.write(text)
    before = git(made.worktree, "rev-parse", "HEAD")
    code, _, err = ended("rn:generator", named(target))
    assert (code, says in err, err.startswith("role: ")) == (2, True, True)
    assert git(made.worktree, "rev-parse", "HEAD") == before


def test_a_role_whose_result_holds_ends_while_another_tasks_role_writes_none(
    made: WorkPlace,
) -> None:
    """Given a steering whose command and guide each wait on their generator in 01-content, and
    the guide's generator's result made, the command's not yet.
    When the guide's generator ends, naming its result.
    Then it gives 0, and the steering has the guide's evaluator next and the command's generator
    still next."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    os.makedirs(os.path.dirname(result(made, "generator")))
    guide = result(made, "generator", rn_files.GUIDE_ID)
    rn_files.write_json(guide, MADE)
    assert ended("rn:generator", named(guide)) == (0, "", "")
    assert nexts(made) == ["generator", "evaluator"]


def test_an_evaluator_is_never_asked_for_another_tasks_result(made: WorkPlace) -> None:
    """Given a steering whose command and guide each wait on their evaluator in 01-content, each
    with its generator's result, and the guide's evaluator's result with nothing more to mend.
    When the guide's evaluator ends, naming its result.
    Then it gives 0, naming nothing of the command's Round, and the command's evaluator is still
    next."""
    value = rn_files.steering()
    value["tasks"][0].update(next="evaluator", entry="01-content")
    value["tasks"][1].update(next="evaluator", entry="01-content")
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    rn_files.write_json(result(made, "generator", rn_files.GUIDE_ID), MADE)
    guide = result(made, "evaluator", rn_files.GUIDE_ID)
    rn_files.write_json(result(made, "play", rn_files.GUIDE_ID), PLAYED)
    rn_files.write_json(guide, GOOD)
    assert ended("rn:evaluator", named(guide)) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"][0]["next"] == "evaluator"


def test_another_tasks_result_out_of_its_schema_leaves_the_role_alone(made: WorkPlace) -> None:
    """Given a steering whose command and guide each wait on their generator in 01-content, the
    command's generator.json not yet JSON, as its generator is still writing it, and the guide's
    generator's result made.
    When the guide's generator ends, naming its result.
    Then it gives 0, and the steering has the guide's evaluator next and the command's generator
    still next."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    write_files(made.tasks, {f"{rn_files.COMMAND_ID}/01-content/generator.json": "{"})
    guide = result(made, "generator", rn_files.GUIDE_ID)
    rn_files.write_json(guide, MADE)
    assert ended("rn:generator", named(guide)) == (0, "", "")
    assert nexts(made) == ["generator", "evaluator"]


def test_two_roles_that_end_at_once_each_move_their_own_task_on(made: WorkPlace) -> None:
    """Given a steering whose command and guide each wait on their generator in 01-content, and
    each generator's result made.
    When both generators end at the same moment, each naming its result.
    Then each gives 0, and the steering has both tasks' evaluators next."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    command = result(made, "generator")
    guide = result(made, "generator", rn_files.GUIDE_ID)
    rn_files.write_json(command, MADE)
    rn_files.write_json(guide, MADE)
    together = threading.Barrier(2)
    gave: dict[str, tuple[int, str, str]] = {}

    def end(path: str) -> None:
        together.wait()
        gave[path] = ended("rn:generator", named(path))

    roles = [threading.Thread(target=end, args=(path,)) for path in (command, guide)]
    for role in roles:
        role.start()
    for role in roles:
        role.join()
    assert gave == {command: (0, "", ""), guide: (0, "", "")}
    assert nexts(made) == ["evaluator", "evaluator"]


def test_a_start_and_a_roles_end_at_once_each_land(made: WorkPlace) -> None:
    """Given a steering whose command waits on its generator in 01-content, its result made, and
    whose guide, with a Fix made, waits on its generator.
    When the orchestrator starts the guide's generator as the command's generator ends.
    Then each gives 0, and the steering has the command's evaluator next and the guide's entry
    02-content, as each write locks the work's folder itself, as a lock file would go into the pull
    request, and a reader that opened the steering before them still reads it whole as it stood, as
    each write replaces the record and a read takes no lock."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    os.makedirs(os.path.join(made.tasks, rn_files.GUIDE_ID, "01-fix"))
    together = threading.Barrier(2)
    gave: dict[str, tuple[int, str]] = {}
    with open(made.steering, encoding="utf-8") as f:
        stood = f.read()
    with open(made.steering, encoding="utf-8") as opened_before:
        _at_once(made, together, gave)
        assert opened_before.read() == stood
    assert gave == {"end": (0, ""), "start": (0, "")}
    command, guide = rn_files.tasks()
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"] == [
            {**command, "entry": "01-content", "next": "evaluator"},
            {**guide, "entry": "02-content"},
        ]


def _at_once(
    made: WorkPlace, together: threading.Barrier, gave: dict[str, tuple[int, str]]
) -> None:

    def end() -> None:
        together.wait()
        code, _, err = ended("rn:generator", named(result(made, "generator")))
        gave["end"] = (code, err)

    def start() -> None:
        together.wait()
        argv = ["start", f".rn/{NAME}", rn_files.GUIDE_ID]
        code, _, err = steering.main(argv, made.worktree, rn_files.RN, str, run)
        gave["start"] = (code, err)

    writes = [threading.Thread(target=each) for each in (end, start)]
    for each in writes:
        each.start()
    for each in writes:
        each.join()


def test_a_refactorer_ends_on_its_result_once_another_tasks_role_has_ended(
    made: WorkPlace,
) -> None:
    """Given a steering whose command waits on its refactorer in 01-refactor, which holds the
    refactorer's result, and whose guide waits on its generator in 01-content, which holds the
    generator's result.
    When the guide's generator ends, then the command's refactorer, each naming its result.
    Then each gives 0, and the steering holds both with their evaluators next."""
    value = rn_files.steering()
    value["tasks"][0].update(next="refactorer", entry="01-refactor")
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    refactored = os.path.join(made.tasks, rn_files.COMMAND_ID, "01-refactor", "refactorer.json")
    rn_files.write_json(refactored, MADE)
    guide = result(made, "generator", rn_files.GUIDE_ID)
    rn_files.write_json(guide, MADE)
    first = ended("rn:generator", named(guide))
    then = ended("rn:refactorer", named(refactored))
    assert (first, then) == ((0, "", ""), (0, "", ""))
    command, other = rn_files.tasks()
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"] == [
            {**command, "entry": "01-refactor", "next": "evaluator"},
            {**other, "entry": "01-content", "next": "evaluator"},
        ]


def test_the_hook_leaves_work_in_another_worktree_alone(made: WorkPlace, tmp_path: Any) -> None:
    """Given the work whose command works in 01-content, and other work in another worktree whose
    role is still writing its result.
    When the command's generator ends, naming its result.
    Then it gives 0, leaving the other's result unchecked."""
    working(made)
    rn_files.write_json(result(made, "generator"), MADE)
    other = WorkPlace(
        rn_files.worktree_of(top(made), str(tmp_path / "rules"), "rules"), "20261127-invoice-rules"
    )
    write_files(other.folder, {"tasks/001/01-content/generator.json": "{"})
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")


def test_the_hook_leaves_the_work_ended_and_an_earlier_rns_alone(made: WorkPlace) -> None:
    """Given the work whose command works in 01-content, and in the same `.rn/` a piece
    of work ended and one of an earlier rn, whose steering is in another form, each with a result
    out of its schema.
    When the generator ends, naming its result in the work.
    Then it gives 0, leaving both unchecked and their steering as it was."""
    working(made)
    rn_files.write_json(result(made, "generator"), MADE)
    done = WorkPlace(made.worktree, "20261125-print")
    rn_files.write_json(done.steering, rn_files.steering(ids=(), at=None))
    earlier = WorkPlace(made.worktree, "20261124-receipts")
    old = {"ost": {"target": "O1"}, "state": {"steps": []}}
    rn_files.write_json(earlier.steering, old)
    for each in (done, earlier):
        write_files(each.folder, {"tasks/001/01-content/generator.json": "{"})
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    with open(earlier.steering, encoding="utf-8") as f:
        assert json.load(f) == old


def test_the_trial_of_the_named_round_is_removed_and_another_tasks_stays(
    made: WorkPlace,
) -> None:
    """Given a command that waits on its evaluator in 01-content, the evaluator's result, and a
    trial's folder of the command's Round and one of the guide's Round left in the temporary
    folder.
    When the command's evaluator ends, naming its result.
    Then it gives 0, the command's trial's folder is gone, and the guide's stays as it was."""
    working(made, next="evaluator")
    played_and_evaluated(made, GOOD)
    trials = temporary(made, "rn-trial")
    command = f"{rn_files.COMMAND_ID}-01-content"
    guide = f"{rn_files.GUIDE_ID}-01-content"
    write_files(os.path.join(trials, command), {"README.md": "# Accounting\n"})
    write_files(os.path.join(trials, guide), {"README.md": "# Guide\n"})
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    assert os.listdir(trials) == [guide]
    with open(os.path.join(trials, guide, "README.md"), encoding="utf-8") as f:
        assert f.read() == "# Guide\n"


@pytest.mark.parametrize("role", ["inspector", "acceptance-tester"])
def test_a_role_that_answers_in_its_reply_alone_runs_no_more_once_it_names_the_work(
    made: WorkPlace, role: str
) -> None:
    """Given the record of the inspector or the acceptance-tester running.
    When it ends with no path last, then naming the work's folder last.
    Then the first end gives 2 saying to name the folder, and the second takes the role out of
    what runs, committing nothing."""
    rn_files.write_json(made.steering, {**rn_files.steering(), "running": [{"part": role}]})
    before = git(made.worktree, "rev-parse", "HEAD")
    code, _, err = ended(f"rn:{role}", "no findings")
    assert (code, "the path that your start names `Work`" in err) == (2, True)
    assert ended(f"rn:{role}", f"no findings\n{made.folder}\n") == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == rn_files.steering()
    assert git(made.worktree, "rev-parse", "HEAD") == before


def test_a_fork_that_names_no_design_ends_and_changes_nothing(made: WorkPlace) -> None:
    """Given the work with the architect running.
    When a fork whose reply doesn't end with a design's path ends.
    Then it gives 0, and the steering stays as it was, as the fork gives its judgment to the
    orchestrator."""
    value = {**rn_files.steering(), "running": [{"part": "architect"}]}
    rn_files.write_json(made.steering, value)
    assert ended("fork", "The total is right.") == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


def test_arguments_of_another_form_give_the_usage() -> None:
    """Given no subcommand.
    When role runs.
    Then it gives 2 with the usage."""
    assert main([], "{}", rn_files.RN) == (2, "", USAGE)


def test_a_task_that_ends_its_phase_moves_the_work_on(made: WorkPlace) -> None:
    """Given a steering standing in the architecture, which waits on no word of the user's, whose
    task waits on its evaluator in 01-content, and a task of the construction, and the evaluator's
    result with nothing more to mend.
    When the evaluator ends.
    Then closed.json holds the architecture's task, completed, and the steering stands in the
    construction with no plan due."""
    phases = [
        {"phase": "inception", "word": "given"},
        {"phase": "architecture"},
        {"phase": "construction"},
    ]
    design = {**rn_files.SOFTWARE_DESIGN, "next": "evaluator", "entry": "01-content"}
    command = {
        "id": rn_files.GUIDE_ID,
        **rn_files.TASKS[0],
        "phase": "construction",
        "next": "generator",
    }
    flow = rn_files.standing_at("architecture", phases=phases)
    rn_files.write_json(made.steering, rn_files.flowing([design, command], flow))
    rn_files.write_json(result(made, "generator"), MADE)
    played_and_evaluated(made, GOOD)
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        ended_on = json.load(f)
    assert ended_on["flow"] == rn_files.standing_at("construction", phases=phases)
    assert "facts" not in ended_on
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert closed == [{"id": rn_files.COMMAND_ID, **design, "evaluated": 1, "closed": "completed"}]


def command_of(work: WorkPlace) -> dict[str, Any]:
    with open(work.steering, encoding="utf-8") as f:
        return json.load(f)["tasks"][0]


def closed_of(work: WorkPlace) -> list[dict[str, Any]]:
    with open(work.closed, encoding="utf-8") as f:
        return json.load(f)["tasks"]


def test_a_play_with_a_hypothesis_leaves_its_task_to_the_evaluator(made: WorkPlace) -> None:
    """Given a command whose evaluator plays its 01-content, and a play with one hypothesis.
    When the evaluator ends, naming play.json.
    Then the command keeps its evaluator next in 01-content, no Round evaluated, and runs no
    more."""
    value = working(made, next="evaluator")
    run = [{"part": rn_files.COMMAND_ID, "role": "evaluator"}]
    rn_files.write_json(made.steering, {**value, "running": run})
    rn_files.write_json(result(made, "play"), PLAYED)
    assert ended("rn:evaluator", named(result(made, "play"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


def test_a_play_with_no_hypothesis_closes_its_task_as_one_found_good(made: WorkPlace) -> None:
    """Given a command, with no refactoring to take, whose evaluator plays its 01-content, and a
    play with no hypothesis.
    When the evaluator ends, naming play.json.
    Then the command is completed, one Round evaluated."""
    value = rn_files.steering()
    del value["tasks"][0]["refactor"]
    value["tasks"][0].update(next="evaluator", entry="01-content")
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "play"), UNDOUBTED)
    assert ended("rn:evaluator", named(result(made, "play"))) == (0, "", "")
    assert [(each["id"], each["closed"], each["evaluated"]) for each in closed_of(made)] == [
        (rn_files.COMMAND_ID, "completed", 1)
    ]


def test_a_play_with_no_hypothesis_of_a_task_to_refactor_goes_to_its_refactorer(
    made: WorkPlace,
) -> None:
    """Given a command that names a refactoring, whose evaluator plays its 01-content, and a play
    with no hypothesis.
    When the evaluator ends, naming play.json.
    Then the command has its refactorer next, one Round evaluated."""
    working(made, next="evaluator")
    rn_files.write_json(result(made, "play"), UNDOUBTED)
    assert ended("rn:evaluator", named(result(made, "play"))) == (0, "", "")
    command = command_of(made)
    assert (command["next"], command["evaluated"], "entry" in command) == ("refactorer", 1, False)


def test_an_evaluation_of_a_round_that_was_never_played_keeps_the_evaluator_going(
    made: WorkPlace,
) -> None:
    """Given a command whose evaluator runs in 01-content, which holds evaluator.json and no
    play.json.
    When the evaluator ends, naming evaluator.json.
    Then it gives 2 saying to write play.json, and the steering stays."""
    value = working(made, next="evaluator")
    rn_files.write_json(result(made, "evaluator"), GOOD)
    code, _, err = ended("rn:evaluator", named(result(made, "evaluator")))
    assert (code, "holds no play.json" in err) == (2, True)
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


def test_an_evaluator_that_names_no_record_is_told_both_it_can_name(made: WorkPlace) -> None:
    """Given a command whose evaluator runs.
    When the evaluator ends with no path.
    Then it gives 2 naming play.json and evaluator.json."""
    working(made, next="evaluator")
    code, _, err = ended("rn:evaluator", "done")
    assert (code, "absolute path of the play.json or evaluator.json" in err) == (2, True)


def test_a_play_out_of_its_schema_keeps_the_evaluator_going(made: WorkPlace) -> None:
    """Given a command whose evaluator plays its 01-content, and a play.json with no hypotheses
    array.
    When the evaluator ends, naming it.
    Then it gives 2 naming play.schema.json, and the steering stays."""
    value = working(made, next="evaluator")
    rn_files.write_json(result(made, "play"), {"result": "played", "experience": ["I ran it."]})
    code, _, err = ended("rn:evaluator", named(result(made, "play")))
    assert (code, "play.schema.json: /hypotheses: is required" in err) == (2, True)
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


def mended(work: WorkPlace, found: dict[str, Any], **fields: Any) -> str:
    value = rn_files.steering()
    value["tasks"][0].update(next="evaluator", entry="01-fix", **fields)
    rn_files.write_json(work.steering, value)
    folder = os.path.join(work.tasks, rn_files.COMMAND_ID, "01-fix")
    write_files(folder, {"problem.md": "The total is off.\n"})
    rn_files.write_json(os.path.join(folder, "fixer.json"), MADE)
    path = os.path.join(folder, "evaluator.json")
    rn_files.write_json(path, found)
    return path


def test_a_mend_that_its_test_finds_good_completes_its_task(made: WorkPlace) -> None:
    """Given a command that names a refactoring, whose evaluator tests its 01-fix, which holds
    problem.md and no play.json, and finds nothing more to mend.
    When the evaluator ends, naming evaluator.json.
    Then the command is completed, with no refactoring and no Round evaluated."""
    path = mended(made, GOOD)
    assert ended("rn:evaluator", named(path)) == (0, "", "")
    assert [(each["id"], each["closed"], each["evaluated"]) for each in closed_of(made)] == [
        (rn_files.COMMAND_ID, "completed", 0)
    ]


def test_a_mend_that_its_test_finds_short_waits_on_the_orchestrator(made: WorkPlace) -> None:
    """Given a command whose evaluator tests its 01-fix, and finds more to mend.
    When the evaluator ends, naming evaluator.json.
    Then the command waits on the orchestrator in 01-fix, no Round evaluated."""
    path = mended(made, MORE)
    assert ended("rn:evaluator", named(path)) == (0, "", "")
    command = command_of(made)
    assert (command["next"], command["entry"], command["evaluated"]) == (
        "orchestrator",
        "01-fix",
        0,
    )


def entry_of_a_test(as_intended: str) -> dict[str, str]:
    return {
        "hypothesis": HYPOTHESIS["hypothesis"],
        "as_intended": as_intended,
        "why": "The command names no file that it takes.",
        "result": "They read a traceback.",
        "record": "invoice/__main__.py:1",
    }


@pytest.mark.parametrize("as_intended", ["yes", "no", "not run"])
def test_an_evaluation_that_says_how_each_hypothesis_was_tested_is_taken(
    made: WorkPlace, as_intended: str
) -> None:
    """Given a command whose evaluator tests its 01-content, and an evaluator.json that says of
    its hypothesis whether it went as intended.
    When the evaluator ends, naming it.
    Then it gives 0, and the command goes on."""
    working(made, next="evaluator")
    found = {**GOOD, "tested": [entry_of_a_test(as_intended)]}
    assert ended("rn:evaluator", named(played_and_evaluated(made, found))) == (0, "", "")
    assert command_of(made)["next"] == "refactorer"


def test_an_evaluation_whose_tested_hypothesis_says_another_word_keeps_the_evaluator_going(
    made: WorkPlace,
) -> None:
    """Given a command whose evaluator tests its 01-content, and an evaluator.json whose tested
    hypothesis says it went partly as intended.
    When the evaluator ends, naming it.
    Then it gives 2 naming the field."""
    working(made, next="evaluator")
    found = {**GOOD, "tested": [entry_of_a_test("partly")]}
    code, _, err = ended("rn:evaluator", named(played_and_evaluated(made, found)))
    assert (code, "/tested/0/as_intended: takes one of yes, no, not run" in err) == (2, True)
