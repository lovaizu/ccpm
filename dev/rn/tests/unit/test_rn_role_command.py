"""The unit cases of role/command.py, rn's hook once a role ends: an agent that isn't rn's left
alone, a role's result moving its task on with nothing committed, a task that ends completed
into the closed tasks, the work found by the result that the role names last, a reply that names
no such result keeping the role going, each result out of its schema keeping the role going, a
role that ends with no result kept going, work in another worktree left alone, the work ended and
the work of an earlier rn left alone, the trials' folders removed, the inspector left alone, in
bypassPermissions the prompt of any tool by a role, or by a conversation that runs rn or any agent
in it, turned down, every other conversation's prompt, every prompt in another mode, and each
question to the user left as it is, and arguments of another form."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
import rn_files
from place import WorkPlace
from repo_files import git, write_files
from role.command import TURNED_DOWN, USAGE, main

NAME = "20261126-invoice-from-statement"
MADE = {"result": "made", "files": [rn_files.COMMAND]}
GOOD = {"result": "evaluated", "good": [], "more": []}


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    """The work in the user's repository with origin, in its own worktree on the work's branch, its
    folder empty."""
    return rn_files.work_with_origin(str(tmp_path), NAME)


def top(work: WorkPlace) -> str:
    """The user's repository, beside the work's worktree."""
    return os.path.join(os.path.dirname(work.worktree), "accounting")


def result(work: WorkPlace, role: str, task: str = rn_files.COMMAND_ID) -> str:
    """The path of the role's result in the task's 01-content."""
    return os.path.join(work.tasks, task, "01-content", f"{role}.json")


def ended(agent: str, said: str) -> tuple[int, str, str]:
    """What the hook gives once the agent ends with its reply's words."""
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


def named(path: str) -> str:
    """A role's reply, its result's path alone on its last line."""
    return f"made\n`{path}`\n"


def test_an_agent_that_isnt_rns_is_left_alone(made: WorkPlace) -> None:
    """Given the work whose worktree holds a change.
    When an agent that isn't one of rn's ends.
    Then it gives 0, and commits nothing."""
    write_files(made.worktree, {rn_files.COMMAND: "print('invoice')\n"})
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("Explore", "done") == (0, "", "")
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


def test_nothing_is_committed_where_nothing_changed(made: WorkPlace) -> None:
    """Given the work whose steering is committed, no task started, and an evaluator's result.
    When the evaluator ends.
    Then it gives 0, and commits nothing."""
    rn_files.committed_steering(made.worktree, made.name, rn_files.steering())
    rn_files.write_json(result(made, "evaluator"), GOOD)
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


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


@pytest.mark.parametrize(("agent", "code"), [("generator", 2), ("evaluator", 0)])
def test_a_role_that_ends_with_no_result_keeps_going(
    made: WorkPlace, agent: str, code: int
) -> None:
    """Given a steering whose command's generator works in 01-content, which holds no result yet,
    and the guide's 01-content holding the role's result.
    When the generator ends, or another role, naming the guide's result.
    Then the generator's end gives 2 naming the command's result to write, so that it goes on, and
    the other role's gives 0, and the steering stays as it is."""
    value = rn_files.steering()
    value["tasks"][0]["entry"] = "01-content"
    rn_files.write_json(made.steering, value)
    os.makedirs(os.path.dirname(result(made, agent)))
    guide = result(made, agent, rn_files.GUIDE_ID)
    rn_files.write_json(guide, MADE if agent == "generator" else GOOD)
    given, _, err = ended(f"rn:{agent}", named(guide))
    assert (given, "holds no generator.json" in err) == (code, code == 2)
    with open(made.steering, encoding="utf-8") as f:
        assert json.load(f) == value


def test_the_hook_leaves_work_in_another_worktree_alone(made: WorkPlace, tmp_path: Any) -> None:
    """Given the work with its steering, and other work in another worktree whose role is still
    writing its result.
    When the generator ends, naming its result in the work.
    Then it gives 0, leaving the other's result unchecked."""
    rn_files.write_json(made.steering, rn_files.steering())
    rn_files.write_json(result(made, "generator"), MADE)
    other = WorkPlace(
        rn_files.worktree_of(top(made), str(tmp_path / "rules"), "rules"), "20261127-invoice-rules"
    )
    write_files(other.folder, {"tasks/001/01-content/generator.json": "{"})
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")


def test_the_hook_leaves_the_work_ended_and_an_earlier_rns_alone(made: WorkPlace) -> None:
    """Given the work with its steering, and in the same `.rn/` a piece of work ended and one of an
    earlier rn, whose steering is in another form, each with a result out of its schema.
    When the generator ends, naming its result in the work.
    Then it gives 0, leaving both unchecked and their steering as it was."""
    rn_files.write_json(made.steering, rn_files.steering())
    rn_files.write_json(result(made, "generator"), MADE)
    done = WorkPlace(made.worktree, "20261125-print")
    rn_files.write_json(done.steering, rn_files.steering(ids=(), stage="inspected"))
    earlier = WorkPlace(made.worktree, "20261124-receipts")
    old = {"ost": {"target": "O1"}, "state": {"steps": []}}
    rn_files.write_json(earlier.steering, old)
    for each in (done, earlier):
        write_files(each.folder, {"tasks/001/01-content/generator.json": "{"})
    assert ended("rn:generator", named(result(made, "generator"))) == (0, "", "")
    with open(earlier.steering, encoding="utf-8") as f:
        assert json.load(f) == old


def test_the_trials_of_the_work_are_removed_once_its_role_ends(made: WorkPlace, temp: str) -> None:
    """Given the work with its steering, and a trial's folder of it left in the temporary folder.
    When the evaluator ends.
    Then the trial's folder is gone."""
    rn_files.committed_steering(made.worktree, made.name, rn_files.steering())
    rn_files.write_json(result(made, "evaluator"), GOOD)
    trials = os.path.join(temp, f"rn-trial-{made.name}")
    write_files(os.path.join(trials, "001-01-content"), {"README.md": "# Accounting\n"})
    assert ended("rn:evaluator", named(result(made, "evaluator"))) == (0, "", "")
    assert not os.path.exists(trials)


def test_the_inspector_that_writes_no_result_is_left_alone(made: WorkPlace) -> None:
    """Given the work whose worktree holds a change.
    When the inspector ends.
    Then it gives 0, and commits nothing, as it writes no result to move the work on."""
    rn_files.write_json(made.steering, rn_files.steering())
    before = git(made.worktree, "rev-parse", "HEAD")
    assert ended("rn:inspector", "no findings") == (0, "", "")
    assert git(made.worktree, "rev-parse", "HEAD") == before


RM = {"command": 'rm -rf "$folder"', "description": "Remove the folder"}


def asked(
    agent: str | None,
    tool: str = "Bash",
    tool_input: dict[str, Any] = RM,
    transcript: str | None = "/t/abc123.jsonl",
    mode: str | None = "bypassPermissions",
) -> tuple[int, str, str]:
    """What the hook gives where Claude Code would ask the user to approve the agent's call of the
    tool with its input, with no agent where the conversation itself calls it, the conversation's
    record at `transcript`, and the permission mode `mode`, with none of either where it's None."""
    hook: dict[str, Any] = {
        "session_id": "abc123",
        "cwd": "/",
        "hook_event_name": "PermissionRequest",
        "tool_name": tool,
        "tool_input": tool_input,
    }
    if mode is not None:
        hook.update(permission_mode=mode)
    if transcript is not None:
        hook.update(transcript_path=transcript)
    if agent is not None:
        hook.update(agent_id="a1", agent_type=agent)
    return main(["asked"], json.dumps(hook), rn_files.RN)


def typed(command: str) -> dict[str, Any]:
    """The record's entry of a command that the user typed, as Claude Code writes it."""
    said = (
        f"<command-message>{command[1:]}</command-message>\n<command-name>{command}</command-name>"
    )
    return {"type": "user", "message": {"role": "user", "content": said}}


def called(skill: str) -> dict[str, Any]:
    """The record's entry of the assistant's call of a skill by the Skill tool, as Claude Code
    writes it."""
    call = {"type": "tool_use", "id": "t1", "name": "Skill", "input": {"skill": skill}}
    return {"type": "assistant", "message": {"role": "assistant", "content": [call]}}


def recorded(tmp_path: Any, *lines: str) -> str:
    """The path of a conversation's record that holds the lines, one entry each."""
    path = os.path.join(str(tmp_path), "abc123.jsonl")
    with open(path, "w", encoding="utf-8") as f:
        f.write("".join(f"{line}\n" for line in lines))
    return path


DENIED = {
    "hookSpecificOutput": {
        "hookEventName": "PermissionRequest",
        "decision": {"behavior": "deny", "message": TURNED_DOWN},
    }
}


@pytest.mark.parametrize(
    ("agent", "tool", "tool_input"),
    [
        ("rn:generator", "Bash", {"command": 'rm -rf "$folder/build"'}),
        ("rn:evaluator", "Bash", {"command": "curl https://example.com"}),
        ("rn:inspector", "WebFetch", {"url": "https://example.com", "prompt": "Read it"}),
        ("rn:fixer", "Write", {"file_path": "/etc/hosts", "content": "x"}),
    ],
    ids=["an-rm", "another-command", "another-tool", "a-write"],
)
def test_the_prompt_of_any_tool_by_rns_role_is_turned_down(
    agent: str, tool: str, tool_input: dict[str, Any]
) -> None:
    """Given one of rn's roles in bypassPermissions, in a conversation with no record of rn's
    start, that calls a tool: Bash with an rm or with another command, or another tool.
    When Claude Code would ask the user to approve it.
    Then the hook denies the prompt with TURNED_DOWN."""
    assert asked(agent, tool, tool_input) == (0, json.dumps(DENIED) + "\n", "")


def test_the_message_tells_the_agent_to_write_the_same_act_so_or_else_ask_for_it() -> None:
    """Given the message that the hook denies a prompt with.
    When the agent reads it.
    Then it says to write the same act so that it meets what the prompt guards against, such as an
    rm with each path written literally or each variable guarded as "${VAR:?}", and run it again,
    and never to reach the act by another tool or route; and, where it can't, not to run the act,
    to ask for it saying what it would do and why, and to go on with the rest of the work."""
    assert "Write the same act so that it meets what the prompt guards against" in TURNED_DOWN
    assert "each path written literally" in TURNED_DOWN
    assert 'guarded as "${VAR:?}"' in TURNED_DOWN
    assert "run it again" in TURNED_DOWN
    assert "Never reach the act by another tool or route" in TURNED_DOWN
    assert "don't run it: ask for it, saying what it would do and why" in TURNED_DOWN
    assert "go on with the rest of the work" in TURNED_DOWN
    assert "another way" not in TURNED_DOWN


@pytest.mark.parametrize(
    ("agent", "start"),
    [(None, typed("/rn:up")), ("general-purpose", typed("/rn:up")), (None, called("rn:up"))],
    ids=["the-conversation", "another-agent", "started-by-an-ai"],
)
def test_the_prompt_in_a_conversation_that_runs_rn_is_turned_down(
    tmp_path: Any, agent: str | None, start: dict[str, Any]
) -> None:
    """Given a conversation in bypassPermissions whose record shows that the user typed /rn:up, or
    that an AI called the skill rn:up, among other entries, and a call of Write by the
    conversation itself, or by an agent in it that isn't rn's.
    When Claude Code would ask the user to approve it.
    Then the hook denies the prompt with TURNED_DOWN."""
    record = recorded(
        tmp_path,
        json.dumps({"type": "user", "message": {"role": "user", "content": "hello"}}),
        json.dumps(start),
        json.dumps({"type": "assistant", "message": {"role": "assistant", "content": []}}),
    )
    write = {"file_path": "/etc/hosts", "content": "x"}
    assert asked(agent, "Write", write, record) == (0, json.dumps(DENIED) + "\n", "")


NO_START_OF_RN = [
    json.dumps(typed("/rn:dn")),
    json.dumps(called("rn:dn")),
    json.dumps({"type": "attachment", "attachment": {"content": "rn:up"}}),
    json.dumps(typed("/rn:up"))[:-2],
    json.dumps({"type": "user", "message": {"role": "user", "content": "run /rn:up later"}}),
    json.dumps(
        {
            "type": "user",
            "message": {
                "role": "user",
                "content": [
                    {
                        "type": "tool_result",
                        "tool_use_id": "t1",
                        "content": "<command-name>/rn:up</command-name>",
                    }
                ],
            },
        }
    ),
    json.dumps(
        {
            "type": "assistant",
            "message": {
                "role": "assistant",
                "content": [{"type": "text", "text": "<command-name>/rn:up</command-name>"}],
            },
        }
    ),
]


@pytest.mark.parametrize(
    "line",
    NO_START_OF_RN,
    ids=[
        "another-command",
        "another-skill-called",
        "another-kind-of-entry",
        "a-line-cut-short",
        "words-that-name-it",
        "a-tools-output",
        "the-assistants-words",
    ],
)
def test_a_conversation_whose_record_shows_no_start_of_rn_keeps_its_prompt(
    tmp_path: Any, line: str
) -> None:
    """Given a conversation in bypassPermissions whose record holds rn:up only where neither the
    user typed it as a command nor an AI called its skill: another command typed, another skill
    called, an entry of another kind, a line cut short that isn't JSON, as the last one while
    Claude Code still writes it, the user's words that name it, a tool's output, or the
    assistant's words; and an rm that the conversation runs.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    assert asked(None, transcript=recorded(tmp_path, line)) == (0, "", "")


def test_a_conversation_with_no_record_keeps_its_prompt(tmp_path: Any) -> None:
    """Given a conversation in bypassPermissions whose record isn't at its transcript_path, and an
    rm that it runs.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    missing = os.path.join(str(tmp_path), "gone.jsonl")
    assert asked(None, transcript=missing) == (0, "", "")


def test_a_conversation_that_names_no_record_keeps_its_prompt() -> None:
    """Given a conversation in bypassPermissions whose hook input holds no transcript_path, and an
    rm that it runs.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    assert asked(None, transcript=None) == (0, "", "")


@pytest.mark.parametrize(
    "agent", ["Explore", "other:generator"], ids=["another-agent", "another-plugins-agent"]
)
def test_an_agent_that_isnt_rns_outside_rn_keeps_its_prompt(agent: str) -> None:
    """Given, in bypassPermissions and in a conversation with no record of rn's start, an rm by an
    agent that isn't rn's, or by another plugin's agent of a role's name.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    assert asked(agent) == (0, "", "")


@pytest.mark.parametrize(
    "mode",
    ["default", "acceptEdits", "auto", "plan", "dontAsk", None],
    ids=["default", "acceptEdits", "auto", "plan", "dontAsk", "none-named"],
)
def test_a_prompt_in_another_mode_is_left_as_it_is(tmp_path: Any, mode: str | None) -> None:
    """Given a conversation whose record shows that the user typed /rn:up, in a permission mode
    other than bypassPermissions or with none named, and an rm by one of rn's roles.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user, as it's how the
    user decides there."""
    record = recorded(tmp_path, json.dumps(typed("/rn:up")))
    assert asked("rn:generator", transcript=record, mode=mode) == (0, "", "")


@pytest.mark.parametrize(
    ("tool", "tool_input"),
    [
        ("AskUserQuestion", {"questions": [{"question": "Which?", "options": []}]}),
        ("ExitPlanMode", {"plan": "Make the hook"}),
    ],
    ids=["AskUserQuestion", "ExitPlanMode"],
)
def test_a_question_to_the_user_keeps_its_prompt(
    tmp_path: Any, tool: str, tool_input: dict[str, Any]
) -> None:
    """Given a conversation in bypassPermissions whose record shows that the user typed /rn:up, and
    a call of AskUserQuestion or ExitPlanMode by one of rn's roles.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the question to the user, as each asks
    the user by design."""
    record = recorded(tmp_path, json.dumps(typed("/rn:up")))
    assert asked("rn:generator", tool, tool_input, record) == (0, "", "")


def test_arguments_of_another_form_give_the_usage() -> None:
    """Given no subcommand.
    When role runs.
    Then it gives 2 with the usage."""
    assert main([], "{}", rn_files.RN) == (2, "", USAGE)
