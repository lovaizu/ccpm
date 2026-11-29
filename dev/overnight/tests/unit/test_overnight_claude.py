"""The cases of how a run is asked of Claude Code and how its reply is read, which support the cases
of one work in test_overnight_work.py."""

from __future__ import annotations

import os

import pytest
from claude import claude_double
from overnight import claude

TOOLS = "Read,Edit,Bash(pytest:*)"


def test_asks_a_new_run_in_the_conversation_named_with_the_prompt_on_stdin(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose conversation overnight has named but not yet started
    When overnight asks Claude Code for a run
    Then it runs `claude -p` in JSON with the work's tools, in a new conversation of that session
    ID by `--session-id`, in the work's folder, the prompt on stdin."""
    double.answer(claude_double.DONE)

    claude_reply_of(work_dir, new=True)

    call = double.calls()[0]
    assert (call["args"], call["stdin"], call["cwd"]) == (
        [
            "-p",
            "--output-format",
            "json",
            "--allowed-tools",
            TOOLS,
            "--session-id",
            claude_double.SESSION_ID,
        ],
        "Move the tests",
        work_dir,
    )


def test_asks_a_run_in_the_same_conversation_by_resume(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose conversation has started
    When overnight asks Claude Code for a run
    Then it runs `claude -p` with `--resume` and the conversation's session ID."""
    double.answer(claude_double.RESUMED)

    claude_reply_of(work_dir, new=False)

    assert double.calls()[0]["args"] == [
        "-p",
        "--output-format",
        "json",
        "--allowed-tools",
        TOOLS,
        "--resume",
        claude_double.SESSION_ID,
    ]


def test_reads_a_run_with_exit_0_and_no_error_as_done(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that exits 0 with a result that says no error
    When overnight reads its reply
    Then the run is done."""
    double.answer(claude_double.DONE)

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (True, "")


def test_reads_the_usage_limit_with_exit_1_as_stopped_with_its_message(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that exits 1 at the usage limit
    When overnight reads its reply
    Then the run stopped for the result's message."""
    double.answer(claude_double.LIMIT)

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (
        False,
        claude_double.LIMIT_TEXT,
    )


def test_reads_the_usage_limit_with_exit_0_as_stopped_with_its_message(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that exits 0 at the usage limit, with a result that says it's an error
    When overnight reads its reply
    Then the run stopped for the result's message."""
    double.answer(claude_double.LIMIT_EXIT_0)

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (
        False,
        claude_double.LIMIT_TEXT,
    )


def test_reads_exit_0_with_a_result_that_doesnt_say_no_error_as_stopped(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that exits 0 with a result that doesn't say whether it's an error
    When overnight reads its reply
    Then the run stopped for the result's message."""
    double.answer(claude_double.NO_IS_ERROR)

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (
        False,
        claude_double.LIMIT_TEXT,
    )


def test_reads_an_error_with_no_result_as_stopped_with_its_stderr(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that exits 1 with no result and a message on stderr
    When overnight reads its reply
    Then the run stopped for the message on stderr."""
    double.answer(claude_double.NO_CONVERSATION)

    reply = claude_reply_of(work_dir, new=False)

    assert (reply.done, reply.reason) == (
        False,
        claude_double.NO_CONVERSATION_TEXT,
    )


def test_reads_a_run_killed_with_no_word_as_stopped_with_its_exit_code(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given Claude Code that a signal kills before it says a word
    When overnight reads its reply
    Then the run stopped for the exit code that it ended with."""
    double.answer(claude_double.KILLED)

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (
        False,
        "claude ended with code -9 and no message",
    )


def test_reads_a_run_in_a_folder_that_is_gone_as_stopped_for_the_missing_folder(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose folder is gone
    When overnight asks Claude Code for a run
    Then the run stopped because claude couldn't start in the folder."""
    double.answer(claude_double.DONE)
    gone = os.path.join(work_dir, "gone")

    reply = claude_reply_of(gone, new=True)

    assert (reply.done, reply.reason) == (
        False,
        f"claude couldn't start: No such file or directory: {gone}",
    )


def test_reads_a_run_with_no_claude_on_the_path_as_stopped_for_the_missing_claude(
    work_dir: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Given a PATH that no longer holds a claude
    When overnight asks Claude Code for a run
    Then the run stopped because there was no claude to start."""
    monkeypatch.setenv("PATH", "")

    reply = claude_reply_of(work_dir, new=True)

    assert (reply.done, reply.reason) == (
        False,
        "claude couldn't start: No such file or directory: claude",
    )


def claude_reply_of(work_dir: str, *, new: bool) -> claude.Reply:
    return claude.ask(work_dir, TOOLS, "Move the tests", claude_double.SESSION_ID, new=new)
