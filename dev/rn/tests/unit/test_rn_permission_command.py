"""The unit cases of permission/command.py, rn's hook where Claude Code would ask the user to
approve an act: in bypassPermissions the prompt of any tool by a role, or by a conversation that
runs rn or any agent in it, turned down, every other conversation's prompt, every prompt in another
mode, and each question to the user left as it is, and arguments of another form."""

from __future__ import annotations

import json
import os
from typing import Any

import pytest
from permission.command import TURNED_DOWN, USAGE, main

RM = {"command": 'rm -rf "$folder"', "description": "Remove the folder"}


def requested(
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
    return main(["requested"], json.dumps(hook))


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
    assert requested(agent, tool, tool_input) == (0, json.dumps(DENIED) + "\n", "")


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
    assert requested(agent, "Write", write, record) == (0, json.dumps(DENIED) + "\n", "")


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
    assert requested(None, transcript=recorded(tmp_path, line)) == (0, "", "")


def test_a_conversation_with_no_record_keeps_its_prompt(tmp_path: Any) -> None:
    """Given a conversation in bypassPermissions whose record isn't at its transcript_path, and an
    rm that it runs.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    missing = os.path.join(str(tmp_path), "gone.jsonl")
    assert requested(None, transcript=missing) == (0, "", "")


def test_a_conversation_that_names_no_record_keeps_its_prompt() -> None:
    """Given a conversation in bypassPermissions whose hook input holds no transcript_path, and an
    rm that it runs.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    assert requested(None, transcript=None) == (0, "", "")


@pytest.mark.parametrize(
    "agent", ["Explore", "other:generator"], ids=["another-agent", "another-plugins-agent"]
)
def test_an_agent_that_isnt_rns_outside_rn_keeps_its_prompt(agent: str) -> None:
    """Given, in bypassPermissions and in a conversation with no record of rn's start, an rm by an
    agent that isn't rn's, or by another plugin's agent of a role's name.
    When Claude Code would ask the user to approve it.
    Then the hook gives 0 with nothing on stdout, leaving the prompt to the user."""
    assert requested(agent) == (0, "", "")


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
    assert requested("rn:generator", transcript=record, mode=mode) == (0, "", "")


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
    assert requested("rn:generator", tool, tool_input, record) == (0, "", "")


def test_arguments_of_another_form_give_the_usage() -> None:
    """Given no subcommand.
    When permission runs.
    Then it gives 2 with the usage."""
    assert main([], "{}") == (2, "", USAGE)
