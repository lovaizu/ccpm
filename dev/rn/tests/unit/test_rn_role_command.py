from __future__ import annotations

import json
import os
import subprocess
import threading
from typing import Any

import pytest
import rn_files
from host import run
from place import WorkPlace
from repo_files import git, write_files
from role.command import USAGE, main
from steering import command as steering

NAME = "20261126-invoice-from-statement"
MADE = {"result": "made", "files": [rn_files.COMMAND]}
POINT = {"result": "point", "point": "Is the total in yen? I recommend yes, as the rules say so."}
GOOD = {"result": "evaluated", "good": [], "more": []}
MORE = {"result": "evaluated", "good": [], "more": [{"condition": "N1", "good_when": "x"}]}


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    return rn_files.work_with_origin(str(tmp_path), NAME)


def top(work: WorkPlace) -> str:
    return os.path.join(os.path.dirname(work.worktree), "accounting")


def result(work: WorkPlace, role: str, task: str = rn_files.COMMAND_ID) -> str:
    return os.path.join(work.tasks, task, "01-content", f"{role}.json")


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
    rn_files.write_json(result(made, "evaluator"), GOOD)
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
    """The steering written with the command at 01-content, as the fields say."""
    value = rn_files.steering()
    value["tasks"][0].update({"entry": "01-content", **fields})
    rn_files.write_json(work.steering, value)
    return value


def test_a_role_that_ends_again_with_the_same_result_changes_nothing(made: WorkPlace) -> None:
    """Given a steering, committed, whose command waits on its evaluator in 01-content, and the
    generator's result there.
    When the generator ends again.
    Then it gives 0, changes nothing in the steering, and commits nothing."""
    value = working(made, next="evaluator")
    rn_files.committed_steering(made.worktree, made.name, value)
    rn_files.write_json(result(made, "generator"), MADE)
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value
    assert git(made.worktree, "rev-parse", "HEAD") == before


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
    rn_files.write_json(result(made, "evaluator"), MORE)
    said = named(result(made, "evaluator"))
    assert [ended("rn:evaluator", said) for _ in range(2)] == [(0, "", "")] * 2
    with open(made.steering, encoding="utf-8") as f:
        command = json.load(f)["tasks"][0]
    assert (command["next"], command["evaluated"]) == ("orchestrator", 1)


def aimed(work: WorkPlace, *tasks: dict[str, Any]) -> None:
    argv = ["aim", f".rn/{NAME}"]
    words = json.dumps(rn_files.aim(list(tasks)))
    assert steering.main(argv, work.worktree, rn_files.RN, lambda: words, run)[0] == 0


def test_a_result_counts_after_an_aim_that_copied_its_tasks_next(made: WorkPlace) -> None:
    """Given a command whose generator runs in 01-content, and an aim, taken in meanwhile, that
    copied the command's next, generator, from the steering and added a task.
    When the generator ends, its result made.
    Then it gives 0, and the command has its evaluator next."""
    working(made, next="generator")
    os.makedirs(os.path.dirname(result(made, "generator")))
    command, guide = rn_files.tasks()
    aimed(made, {**command, "next": "generator"}, guide, rn_files.TASKS[0])
    rn_files.write_json(result(made, "generator"), MADE)
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    assert nexts(made)[0] == "evaluator"


GO_ON = (
    " To go on from what the role left in the worktree, give an aim whose task 001 names as its"
    " next the role to take it, or completed where what was made holds."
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
    """Given a command that has let go of 01-content, or whose evaluator gave its result there
    after its generator's.
    When 01-content's generator ends, then ends again, its reply carrying the steering's words
    broken over lines.
    Then the first end gives 2 with the words, why, and the aim that goes on, and the second gives
    0, with the steering as it was."""
    value = working(made, **fields)
    for role, given in results.items():
        rn_files.write_json(result(made, role), given)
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


def test_a_role_whose_task_closed_ends_on_its_reply_alone(made: WorkPlace) -> None:
    """Given a command that an aim left out while its generator ran in 01-content, and a result
    that the generator wrote there after, out of its form.
    When the generator ends, then ends again, its reply carrying the steering's words.
    Then the first end gives 2 with the words and asks for what it made in the reply, and no
    result file, the second gives 0, and nothing of the command's Rounds is left."""
    working(made, next="generator")
    aimed(made, rn_files.tasks()[1])
    path = result(made, "generator")
    rn_files.write_json(path, {})
    words = (
        "The steering didn't take the generator's result in 01-content of task 001, as the task"
        " has closed as canceled. Where the work still needs what the role made, found, or asks,"
        " give an aim with a new task for it."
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
    ["", "done", "relative", "missing", "another-role", "outside-tasks", "outside-work"],
)
def test_a_reply_that_names_no_result_keeps_the_role_going(
    made: WorkPlace, tmp_path: Any, said: str
) -> None:
    """Given the work with its steering, and a generator's result in it.
    When the generator ends with no words, with words but no path last, or naming last a relative
    path, a result that isn't there, another role's result, a file of its name outside the
    task's Rounds, or one outside rn's work.
    Then it gives 2 saying to end the reply with its result's path, and the steering stays."""
    rn_files.write_json(made.steering, rn_files.steering())
    rn_files.write_json(result(made, "generator"), MADE)
    rn_files.write_json(result(made, "evaluator"), GOOD)
    rn_files.write_json(os.path.join(made.folder, "generator.json"), MADE)
    stray = os.path.join(str(tmp_path), "tasks", "001", "01-content", "generator.json")
    rn_files.write_json(stray, MADE)
    reply = {
        "": "",
        "done": "done",
        "relative": named(os.path.relpath(result(made, "generator"))),
        "missing": named(result(made, "generator", rn_files.GUIDE_ID)),
        "another-role": named(result(made, "evaluator")),
        "outside-tasks": named(os.path.join(made.folder, "generator.json")),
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
    whose guide is not started.
    When the orchestrator starts the guide's generator as the command's generator ends.
    Then each gives 0, and the steering has the command's evaluator next and the guide's entry
    01-content, as steering writes the work's record under a lock that each write takes."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    together = threading.Barrier(2)
    gave: dict[str, tuple[int, str]] = {}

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
    assert gave == {"end": (0, ""), "start": (0, "")}
    command, guide = rn_files.tasks()
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"] == [
            {**command, "entry": "01-content", "next": "evaluator"},
            {**guide, "entry": "01-content"},
        ]


def test_a_refactorer_ends_on_its_result_once_another_tasks_role_has_ended(
    made: WorkPlace,
) -> None:
    """Given a steering whose command waits on its refactorer in 01-content, which holds the
    refactorer's result, and whose guide waits on its generator in 01-content, which holds the
    generator's result.
    When the guide's generator ends, then the command's refactorer, each naming its result.
    Then each gives 0, the steering holds the guide alone with its evaluator next, and closed.json
    holds the command, completed."""
    value = rn_files.steering()
    value["tasks"][0].update(next="refactorer", entry="01-content", evaluated=1)
    value["tasks"][1]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    rn_files.write_json(result(made, "generator"), MADE)
    rn_files.write_json(result(made, "evaluator"), GOOD)
    rn_files.write_json(result(made, "refactorer"), MADE)
    guide = result(made, "generator", rn_files.GUIDE_ID)
    rn_files.write_json(guide, MADE)
    first = ended("rn:generator", named(guide))
    then = ended("rn:refactorer", named(result(made, "refactorer")))
    assert (first, then) == ((0, "", ""), (0, "", ""))
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f)["tasks"] == [
            {**rn_files.tasks((rn_files.GUIDE_ID,))[0], "entry": "01-content", "next": "evaluator"}
        ]
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert [(each["id"], each["closed"]) for each in closed] == [(rn_files.COMMAND_ID, "completed")]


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
    made: WorkPlace, temp: str
) -> None:
    """Given a command that waits on its evaluator in 01-content, the evaluator's result, and a
    trial's folder of the command's Round and one of the guide's Round left in the temporary
    folder.
    When the command's evaluator ends, naming its result.
    Then it gives 0, the command's trial's folder is gone, and the guide's stays as it was."""
    working(made, next="evaluator")
    rn_files.write_json(result(made, "evaluator"), GOOD)
    trials = os.path.join(temp, f"rn-trial-{made.name}")
    command = f"{rn_files.COMMAND_ID}-01-content"
    guide = f"{rn_files.GUIDE_ID}-01-content"
    write_files(os.path.join(trials, command), {"README.md": "# Accounting\n"})
    write_files(os.path.join(trials, guide), {"README.md": "# Guide\n"})
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    assert os.listdir(trials) == [guide]
    with open(os.path.join(trials, guide, "README.md"), encoding="utf-8") as f:
        assert f.read() == "# Guide\n"


def test_the_inspector_that_writes_no_result_is_left_alone(made: WorkPlace) -> None:
    """Given the work whose worktree holds a change.
    When the inspector ends.
    Then it gives 0, and commits nothing, as it writes no result to move the work on."""
    rn_files.write_json(made.steering, rn_files.steering())
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("rn:inspector", "no findings") == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


def test_arguments_of_another_form_give_the_usage() -> None:
    """Given no subcommand.
    When role runs.
    Then it gives 2 with the usage."""
    assert main([], "{}", rn_files.RN) == (2, "", USAGE)


def test_a_task_that_ends_its_stage_moves_the_work_to_the_next(made: WorkPlace) -> None:
    """Given a steering standing in the design, which waits on no word of the user's, whose task
    waits on its evaluator in 01-content, and a task of development and tests, and the
    evaluator's result with nothing more to mend.
    When the evaluator ends.
    Then the steering holds the task of development and tests alone and stands there, and
    closed.json holds the design's task, completed."""
    stages = [
        {"stage": "hearing", "word": "given"},
        {"stage": "design"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    design = {**rn_files.DESIGN, "next": "evaluator", "entry": "01-content"}
    command = {
        "id": rn_files.GUIDE_ID,
        **rn_files.TASKS[0],
        "stage": "development-and-tests",
        "next": "generator",
    }
    flow = rn_files.standing_at("design", stages=stages)
    rn_files.write_json(made.steering, rn_files.flowing([design, command], flow))
    rn_files.write_json(result(made, "generator"), MADE)
    rn_files.write_json(result(made, "evaluator"), GOOD)
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    moved = rn_files.standing_at("development-and-tests", stages=stages)
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == rn_files.flowing([command], moved)
    with open(made.closed, encoding="utf-8") as f:
        closed = json.load(f)["tasks"]
    assert closed == [{"id": rn_files.COMMAND_ID, **design, "evaluated": 1, "closed": "completed"}]


REPORT = (
    "<task-notification>\n<task-id>ae6d</task-id>\n<status>completed</status>\n"
    '<summary>Agent "Search the hooks" finished</summary>\n<result>A</result>\n'
    "</task-notification>"
)
HOLDS = "This part of rn's orchestrator.md holds now, as at every turn:\n\n"


def reported(prompt: str, plugin_root: str, **more: str) -> tuple[int, str, str]:
    given = json.dumps({"hook_event_name": "UserPromptSubmit", "prompt": prompt, **more})
    return main(["reported"], given, plugin_root)


def context(printed: str) -> str:
    output = json.loads(printed)["hookSpecificOutput"]
    assert output["hookEventName"] == "UserPromptSubmit"
    return output["additionalContext"]


def test_an_agents_report_shows_the_section_on_the_tasks_as_it_stands(tmp_path: Any) -> None:
    """Given a plugin whose orchestrator.md has the section The tasks between two others.
    When a background agent's report comes.
    Then it gives the line that says the part holds, and the section from its heading to the
    next heading."""
    text = "## Steps\n\n### The tasks\n\nPull.\n\n- Again.\n\n### On `/rn:up`\n\nFind.\n"
    write_files(str(tmp_path), {"domain/orchestrator.md": text})
    code, printed, err = reported(REPORT, str(tmp_path))
    assert (code, err) == (0, "")
    assert context(printed) == HOLDS + "### The tasks\n\nPull.\n\n- Again."


def test_the_shipped_orchestrator_holds_the_section_on_the_tasks() -> None:
    """Given rn as it ships.
    When a background agent's report comes.
    Then it gives the section The tasks, with no heading after its own."""
    said = context(reported(REPORT, rn_files.RN)[1])
    assert said.startswith(HOLDS + "### The tasks\n\n")
    assert "\n#" not in said[len(HOLDS) :]


@pytest.mark.parametrize(
    ("prompt", "more"),
    [
        ("Why is <result> empty in <task-notification>?", {}),
        ("<task-notification>\n<summary>Background command finished</summary>", {}),
        (REPORT, {"agent_id": "a1"}),
    ],
    ids=["users-own", "commands-notice", "in-a-subagent"],
)
def test_a_prompt_that_brings_the_orchestrator_no_report_shows_nothing(
    prompt: str, more: dict[str, str]
) -> None:
    """Given rn as it ships.
    When the user's own prompt, a background command's notice, or a report in a subagent comes.
    Then it gives nothing."""
    assert reported(prompt, rn_files.RN, **more) == (0, "", "")


def test_a_hook_that_cant_run_lets_the_prompt_go_on(tmp_path: Any) -> None:
    """Given the hook's command in the skill up, and a plugin root that holds no script.
    When Claude Code runs it.
    Then it ends with 1, as 2 would block the prompt, and the report would be lost."""
    with open(os.path.join(rn_files.RN, "skills", "up", "SKILL.md"), encoding="utf-8") as f:
        command = f.read().split("command: ", 1)[1].splitlines()[0]
    env = {**os.environ, "CLAUDE_PLUGIN_ROOT": str(tmp_path)}
    ran = subprocess.run(["sh", "-c", command], input="{}", env=env, text=True, check=False)
    assert ran.returncode == 1
