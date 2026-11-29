"""The cases of one work's runs: done, retried in the same conversation after growing waits, or
failed once its retries run out, which support the cases of the `overnight` command in
test_overnight_command.py."""

from __future__ import annotations

import os
import uuid
from datetime import datetime

import pytest
from claude import claude_double
from conftest import TOOLS, Clock, log_of, state_of
from overnight import record, work

PROMPT = "Move the tests in tests/unittest_old/ to pytest"
SESSION_ID = claude_double.SESSION_ID


class Stopped(Exception):
    """What stops overnight's process in a case, as the system stops it when the computer
    restarts."""


def test_a_work_whose_first_run_ends_with_no_error_is_done_after_one_run(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run ends with no error
    When overnight carries it
    Then the work is done after 1 run, in the conversation that overnight named for it, and its log
    says so."""
    double.answer(claude_double.DONE)

    record_dir = carry(work_dir, 7)

    assert (state_of(record_dir), log_of(record_dir)) == (
        {"status": "done", "dir": work_dir, "session_id": named(double), "runs": 1},
        "23:00 run 1 started\n23:00 run 1 done\nwork 20261128-230012 done after 1 run\n",
    )


def test_a_stopped_run_is_retried_after_5_minutes_until_done(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run the usage limit stops, and whose second ends with no error
    When overnight carries it
    Then the work is done after 2 runs, the second 5 minutes after the stop, and its log says why
    the first stopped and when the retry is."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED)

    record_dir = carry(work_dir, 7)

    assert (state_of(record_dir), log_of(record_dir)) == (
        {"status": "done", "dir": work_dir, "session_id": named(double), "runs": 2},
        (
            "23:00 run 1 started\n"
            f"23:00 run 1 stopped: {claude_double.LIMIT_TEXT}. Retry 1 of 7 at 23:05.\n"
            "23:05 run 2 started\n"
            "23:05 run 2 done\n"
            "work 20261128-230012 done after 2 runs\n"
        ),
    )


def test_a_retry_asks_claude_to_go_on_in_the_conversation_of_the_stop(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run the usage limit stops in a conversation
    When overnight retries it
    Then it asks Claude Code to go on, by --resume in that conversation, in the work's folder."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED)

    carry(work_dir, 7)

    retry = double.calls()[1]
    assert (retry["args"][-2:], retry["stdin"], retry["cwd"]) == (
        ["--resume", named(double)],
        work.GO_ON,
        work_dir,
    )


def test_a_work_waiting_for_its_retry_is_recorded_as_running_after_its_runs(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run the usage limit stops in a conversation
    When overnight waits for its retry
    Then the work's state.json says it's running, in that conversation, after 1 run."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED)
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)
    seen: list[dict[str, object]] = []

    work.carry(
        record_dir,
        work.Work(work_dir, TOOLS, PROMPT, 7),
        work.Clock(clock.now, lambda seconds: seen.append(state_of(record_dir))),
    )

    assert seen == [{"status": "running", "dir": work_dir, "session_id": named(double), "runs": 1}]


def test_a_work_whose_folder_is_gone_is_retried_then_failed(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work with 1 retry, whose folder is gone before its first run
    When overnight carries it
    Then each run stops because claude couldn't start, and the work is failed after 2 runs, in the
    conversation that overnight named for it."""
    double.answer(claude_double.DONE, claude_double.DONE)
    os.rmdir(work_dir)

    record_dir = carry(work_dir, 1)

    state = state_of(record_dir)
    session_id = state.pop("session_id")
    stop = f"claude couldn't start: No such file or directory: {work_dir}"
    assert (state, uuid.UUID(session_id).version, log_of(record_dir)) == (
        {"status": "failed", "dir": work_dir, "runs": 2},
        4,
        (
            "23:00 run 1 started\n"
            f"23:00 run 1 stopped: {stop}. Retry 1 of 1 at 23:05.\n"
            "23:05 run 2 started\n"
            f"23:05 run 2 stopped: {stop}. No retries left.\n"
            "work 20261128-230012 failed after 2 runs\n"
        ),
    )


def test_the_waits_are_5_then_10_then_60_minutes_each(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first 4 runs the usage limit stops
    When overnight retries it
    Then it waits 5 minutes before the first retry, 10 before the second, and 60 before each
    after that."""
    double.answer(
        claude_double.LIMIT,
        claude_double.LIMIT,
        claude_double.LIMIT,
        claude_double.LIMIT,
        claude_double.RESUMED,
    )

    record_dir = carry(work_dir, 7)

    assert log_of(record_dir) == (
        "23:00 run 1 started\n"
        f"23:00 run 1 stopped: {claude_double.LIMIT_TEXT}. Retry 1 of 7 at 23:05.\n"
        "23:05 run 2 started\n"
        f"23:05 run 2 stopped: {claude_double.LIMIT_TEXT}. Retry 2 of 7 at 23:15.\n"
        "23:15 run 3 started\n"
        f"23:15 run 3 stopped: {claude_double.LIMIT_TEXT}. Retry 3 of 7 at 00:15.\n"
        "00:15 run 4 started\n"
        f"00:15 run 4 stopped: {claude_double.LIMIT_TEXT}. Retry 4 of 7 at 01:15.\n"
        "01:15 run 5 started\n"
        "01:15 run 5 done\n"
        "work 20261128-230012 done after 5 runs\n"
    )


def test_a_work_done_on_its_last_retry_is_done(double: claude_double.Double, work_dir: str) -> None:
    """Given a work with 1 retry, whose first run the usage limit stops
    When its one retry ends with no error
    Then the work is done after 2 runs."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED)

    record_dir = carry(work_dir, 1)

    assert state_of(record_dir) == {
        "status": "done",
        "dir": work_dir,
        "session_id": named(double),
        "runs": 2,
    }


def test_a_work_stopped_once_more_than_its_retries_is_failed(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work with 1 retry, whose runs the usage limit stops each time
    When its one retry stops too
    Then the work is failed after 2 runs, and its log says no retries are left."""
    double.answer(claude_double.LIMIT, claude_double.LIMIT)

    record_dir = carry(work_dir, 1)

    assert (state_of(record_dir), log_of(record_dir)) == (
        {"status": "failed", "dir": work_dir, "session_id": named(double), "runs": 2},
        (
            "23:00 run 1 started\n"
            f"23:00 run 1 stopped: {claude_double.LIMIT_TEXT}. Retry 1 of 1 at 23:05.\n"
            "23:05 run 2 started\n"
            f"23:05 run 2 stopped: {claude_double.LIMIT_TEXT}. No retries left.\n"
            "work 20261128-230012 failed after 2 runs\n"
        ),
    )


def test_a_work_with_no_retries_is_failed_at_its_first_stop(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work with 0 retries
    When the usage limit stops its first run
    Then the work is failed after 1 run, with no retry."""
    double.answer(claude_double.LIMIT)

    record_dir = carry(work_dir, 0)

    assert (state_of(record_dir), log_of(record_dir)) == (
        {"status": "failed", "dir": work_dir, "session_id": named(double), "runs": 1},
        (
            "23:00 run 1 started\n"
            f"23:00 run 1 stopped: {claude_double.LIMIT_TEXT}. No retries left.\n"
            "work 20261128-230012 failed after 1 run\n"
        ),
    )


def test_a_run_stopped_before_claude_code_names_its_conversation_is_retried_in_it(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run a signal kills before Claude Code says a word
    When overnight retries it
    Then it asks Claude Code to go on, by --resume in the conversation that overnight named for
    the first run."""
    double.answer(claude_double.KILLED, claude_double.RESUMED)

    carry(work_dir, 7)

    retry = double.calls()[1]
    assert (retry["args"][-2:], retry["stdin"]) == (["--resume", named(double)], work.GO_ON)


def test_a_first_run_that_couldnt_start_is_retried_by_starting_its_conversation_once_claude_is_back(
    double: claude_double.Double, work_dir: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Given a work whose first run couldn't start, as no claude was on the PATH, so that Claude
    Code never kept its conversation
    When overnight retries it once claude is back on the PATH
    Then the retry starts the conversation under the name that overnight gave it, with the work's
    prompt, by --session-id, and the work is done after 2 runs."""
    double.answer(claude_double.NO_CONVERSATION, claude_double.DONE)
    monkeypatch.setenv("PATH", "")
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)

    def back(seconds: float) -> None:
        clock.sleep(seconds)
        monkeypatch.setenv("PATH", double.path)

    work.carry(record_dir, work.Work(work_dir, TOOLS, PROMPT, 7), work.Clock(clock.now, back))

    resumed, started = double.calls()
    session_id = state_of(record_dir)["session_id"]
    stop = "claude couldn't start: No such file or directory: claude"
    assert (
        resumed["args"][-2:],
        started["args"][-2:],
        started["stdin"],
        state_of(record_dir),
        log_of(record_dir),
    ) == (
        ["--resume", session_id],
        ["--session-id", session_id],
        PROMPT,
        {"status": "done", "dir": work_dir, "session_id": session_id, "runs": 2},
        (
            "23:00 run 1 started\n"
            f"23:00 run 1 stopped: {stop}. Retry 1 of 7 at 23:05.\n"
            "23:05 run 2 started\n"
            "23:05 run 2 done\n"
            "work 20261128-230012 done after 2 runs\n"
        ),
    )


def test_a_work_recorded_as_running_goes_on_in_its_conversation_as_a_retry(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work recorded as running after 1 run in a conversation, as when its queue stopped
    When overnight carries it
    Then its next run is run 2, asking Claude Code to go on by --resume in that conversation, and
    the work is done after 2 runs."""
    double.answer(claude_double.RESUMED)
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)
    record.write(record_dir, record.State("running", work_dir, SESSION_ID, 1))

    work.carry(record_dir, work.Work(work_dir, TOOLS, PROMPT, 7), clock.of_work())

    call = double.calls()[0]
    assert (call["args"][-2:], call["stdin"], state_of(record_dir), log_of(record_dir)) == (
        ["--resume", SESSION_ID],
        work.GO_ON,
        {"status": "done", "dir": work_dir, "session_id": SESSION_ID, "runs": 2},
        "23:00 run 2 started\n23:00 run 2 done\nwork 20261128-230012 done after 2 runs\n",
    )


def test_a_work_whose_carrying_stopped_in_its_first_run_goes_on_in_its_conversation_as_a_retry(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose carrying stopped while its first run went on, as when its queue stopped
    When overnight carries it again
    Then the stopped run counts as run 1, and the next is run 2, asking Claude Code to go on by
    --resume in the conversation that overnight named for the first run, and the work is done
    after 2 runs."""
    double.answer(claude_double.DONE, claude_double.RESUMED)
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)
    times = iter([clock.now()])

    def stopping() -> datetime:
        try:
            return next(times)
        except StopIteration:
            raise Stopped from None

    with pytest.raises(Stopped):
        work.carry(
            record_dir, work.Work(work_dir, TOOLS, PROMPT, 7), work.Clock(stopping, clock.sleep)
        )
    work.carry(record_dir, work.Work(work_dir, TOOLS, PROMPT, 7), clock.of_work())

    retry = double.calls()[1]
    assert (retry["args"][-2:], retry["stdin"], state_of(record_dir), log_of(record_dir)) == (
        ["--resume", named(double)],
        work.GO_ON,
        {"status": "done", "dir": work_dir, "session_id": named(double), "runs": 2},
        (
            "23:00 run 1 started\n"
            "23:00 run 2 started\n"
            "23:00 run 2 done\n"
            "work 20261128-230012 done after 2 runs\n"
        ),
    )


def test_a_waiting_work_is_recorded_as_running_after_1_run_as_its_first_run_starts(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work recorded as waiting
    When overnight starts its first run
    Then the work's state.json says it's running, in the conversation that overnight names for it,
    a new one, after 1 run, which counts the run that starts, so that a stop cuts no run
    uncounted."""
    double.answer(claude_double.DONE)
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)
    seen: list[dict[str, object]] = []

    def now() -> datetime:
        seen.append(state_of(record_dir))
        return clock.now()

    work.carry(record_dir, work.Work(work_dir, TOOLS, PROMPT, 7), work.Clock(now, clock.sleep))

    assert seen[0] == {"status": "running", "dir": work_dir, "session_id": named(double), "runs": 1}


def test_a_reply_of_claude_in_a_form_overnight_doesnt_know_fails_the_work_with_why(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a work whose first run exits 0 and prints JSON that isn't an object
    When overnight carries it
    Then the work is failed after 1 run, in its conversation, and its log says why, and that it
    failed."""
    double.answer(claude_double.NOT_AN_OBJECT)

    record_dir = carry(work_dir, 7)

    assert (state_of(record_dir), log_of(record_dir)) == (
        {"status": "failed", "dir": work_dir, "session_id": named(double), "runs": 1},
        (
            "23:00 run 1 started\n"
            "23:00 overnight couldn't go on: AttributeError: 'list' object has no attribute"
            " 'get'\n"
            "work 20261128-230012 failed after 1 run\n"
        ),
    )


def named(double: claude_double.Double) -> str:
    """The session ID that overnight gave Claude Code for the new conversation of the work's first
    run, by --session-id, which it makes anew for each work, as a version 4 UUID."""
    args = double.calls()[0]["args"]
    session_id = args[args.index("--session-id") + 1]
    assert uuid.UUID(session_id).version == 4
    return session_id


def carry(work_dir: str, retries: int) -> str:
    clock = Clock()
    record_dir = record.start(clock.now(), work_dir)
    work.carry(
        record_dir,
        work.Work(work_dir, TOOLS, PROMPT, retries),
        clock.of_work(),
    )
    return record_dir
