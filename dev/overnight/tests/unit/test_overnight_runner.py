"""The cases of which work of the queue runs when: one at a time, in the order added, each once the
one before ends, done or failed, which support the cases of the `overnight` command in
test_overnight_command.py."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import pytest
from claude import claude_double
from conftest import Clock, add_to_queue, folders, state_of
from overnight import queue, record, runner, work

SHOP = "Move the tests in tests/unittest_old/ to pytest"
API = "Add type hints to src/, run mypy until it passes"
SESSION_ID = claude_double.SESSION_ID


def test_the_queues_works_run_one_after_another_in_the_order_added(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue of two works, each of whose first run ends with no error
    When the runner runs the queue
    Then the first added runs, then the second, each done after 1 run, and the queue holds no
    work."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(shop), status_runs(api), queued()) == (
        [work_dir, api_dir],
        ("done", 1),
        ("done", 1),
        [],
    )


def test_a_nights_ten_works_added_while_the_first_waits_each_run_once_in_the_order_added(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a queue of one work, whose first run the usage limit stops, and nine more works added
    one after another as it waits for its retry
    When the runner runs the queue
    Then the first goes on and is done after 2 runs, and then each of the nine runs once, in the
    order added, and is done after 1 run, and the queue holds no work."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, *[claude_double.DONE] * 9)
    dirs = folders(str(tmp_path), 10)
    added = [add_to_queue(dirs[0], SHOP, 7)]
    clock = Clock()
    clock.during_sleep = lambda: added.extend(add_to_queue(d, SHOP, 7) for d in dirs[1:])

    runner.run(clock.of_work())

    assert (cwds(double), [status_runs(record_dir) for record_dir in added], queued()) == (
        [dirs[0], *dirs],
        [("done", 2)] + [("done", 1)] * 9,
        [],
    )


def test_a_work_whose_retries_run_out_lets_the_next_run(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue of a work with no retries, whose first run the usage limit stops, and a second
    work
    When the runner runs the queue
    Then the first work is failed after 1 run, and the second runs after it and is done."""
    double.answer(claude_double.LIMIT, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 0)
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(shop), status_runs(api)) == (
        [work_dir, api_dir],
        ("failed", 1),
        ("done", 1),
    )


def test_a_runner_started_while_another_runs_runs_nothing(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner whose first work waits for its retry, with a second work behind it
    When another runner starts
    Then the other runs no work, and the second work still waits its turn."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7)
    clock = Clock()
    seen: list[tuple[int, str]] = []

    def another_runner() -> None:
        runner.run(clock.of_work())
        seen.append((len(double.calls()), state_of(api)["status"]))

    clock.during_sleep = another_runner

    runner.run(clock.of_work())

    assert seen == [(1, "waiting")]


def test_a_runner_that_found_the_queue_empty_lets_the_next_runner_run(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a runner that ended, as it found the queue empty
    When a work is added and a runner starts
    Then the new runner runs the work, and it's done."""
    double.answer(claude_double.DONE)
    runner.run(Clock().of_work())
    shop = add_to_queue(work_dir, SHOP, 7)

    runner.run(Clock().of_work())

    assert status_runs(shop) == ("done", 1)


def test_a_stopped_queue_goes_on_from_its_running_work_in_its_conversation(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue stopped while its first work ran, after 1 run in a conversation, with a
    second work waiting
    When a runner runs the queue
    Then the first work goes on by --resume in its conversation and is done after 2 runs, and
    then the second runs its prompt and is done after 1 run."""
    double.answer(claude_double.RESUMED, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7)
    record.write(shop, record.State("running", work_dir, SESSION_ID, 1))
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    first, second = double.calls()
    assert (
        (first["cwd"], first["args"][-2:], first["stdin"]),
        (second["cwd"], second["stdin"]),
        status_runs(shop),
        status_runs(api),
    ) == (
        (work_dir, ["--resume", SESSION_ID], work.GO_ON),
        (api_dir, API),
        ("done", 2),
        ("done", 1),
    )


def test_an_ended_work_left_in_the_queue_runs_no_more(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a queue that stopped as its one work ended, leaving it recorded as done in the queue
    When a runner runs the queue
    Then no work runs, and the queue holds no work."""
    shop = add_to_queue(work_dir, SHOP, 7)
    record.write(shop, record.State("done", work_dir, SESSION_ID, 1))

    runner.run(Clock().of_work())

    assert (double.calls(), queued()) == ([], [])


def test_a_work_added_as_the_one_before_ends_runs(
    double: claude_double.Double, work_dir: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Given a runner that finds the queue empty, as the one work before has ended
    When a work is added and a runner starts, as the command does, the moment the runner lets go
    of the queue
    Then the work runs, and is done after 1 run."""
    double.answer(claude_double.DONE)
    held = queue.held
    added: list[str] = []

    @contextmanager
    def held_then_add() -> Iterator[list[queue.Entry]]:
        monkeypatch.setattr(queue, "held", held)
        with held() as entries:
            yield entries
        added.append(add_to_queue(work_dir, SHOP, 7))
        runner.run(Clock().of_work())

    monkeypatch.setattr(queue, "held", held_then_add)

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(added[0])) == ([work_dir], ("done", 1))


def cwds(double: claude_double.Double) -> list[str]:
    """The folder of each run that claude was asked, in order."""
    return [call["cwd"] for call in double.calls()]


def status_runs(record_dir: str) -> tuple[str, int]:
    state = state_of(record_dir)
    return state["status"], state["runs"]


def queued() -> list[queue.Entry]:
    with queue.held() as entries:
        return list(entries)
