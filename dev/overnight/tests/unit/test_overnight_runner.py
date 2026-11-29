"""The cases of which works of the queue run when: up to the queue's count at once, in the order
added, each once one of those running ends, done or failed, once its start time has come, and once
no work runs in its folder, which support the cases of the `overnight` command in
test_overnight_command.py."""

from __future__ import annotations

import os
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime
from typing import Any

import pytest
from claude import claude_double
from conftest import (
    Clock,
    add_to_queue,
    cwds,
    first_line,
    folders,
    log_of,
    run_at_once,
    state_of,
)
from overnight import queue, record, runner, work

SHOP = "Move the tests in tests/unittest_old/ to pytest"
API = "Add type hints to src/, run mypy until it passes"
SESSION_ID = claude_double.SESSION_ID
# Start times of the night that each case's clock starts at 23:00:12 on 28 November 2026.
AT_0100 = datetime(2026, 11, 29, 1, 0)
AT_0430 = datetime(2026, 11, 29, 4, 30)


def test_a_queue_that_runs_1_work_at_once_runs_its_works_one_after_another_in_the_order_added(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue that runs 1 work at once, of two works, each of whose first run ends with no
    error
    When the runner runs the queue
    Then the first added runs, then the second, each done after 1 run, and the queue holds no
    work."""
    double.answer(claude_double.DONE, claude_double.DONE)
    run_at_once(1)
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
    """Given a queue that runs 1 work at once, of one work, whose first run the usage limit stops,
    and nine more works added one after another as it waits for its retry
    When the runner runs the queue
    Then the first goes on and is done after 2 runs, and then each of the nine runs once, in the
    order added, and is done after 1 run, and the queue holds no work."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, *[claude_double.DONE] * 9)
    dirs = folders(str(tmp_path), 10)
    run_at_once(1)
    added = [add_to_queue(dirs[0], SHOP, 7)]
    clock = Clock()

    def add_nine_once() -> None:
        if len(added) == 1:
            added.extend(add_to_queue(d, SHOP, 7) for d in dirs[1:])

    clock.during_sleep = add_nine_once

    runner.run(clock.of_work())

    assert (cwds(double), [status_runs(record_dir) for record_dir in added], queued()) == (
        [dirs[0], *dirs],
        [("done", 2)] + [("done", 1)] * 9,
        [],
    )


def test_a_work_whose_retries_run_out_lets_the_next_run(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue that runs 1 work at once, of a work with no retries, whose first run the usage
    limit stops, and a second work
    When the runner runs the queue
    Then the first work is failed after 1 run, and the second runs after it and is done."""
    double.answer(claude_double.LIMIT, claude_double.DONE)
    run_at_once(1)
    shop = add_to_queue(work_dir, SHOP, 0)
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(shop), status_runs(api)) == (
        [work_dir, api_dir],
        ("failed", 1),
        ("done", 1),
    )


def test_a_work_whose_record_cant_be_written_lets_the_next_run_and_says_why_in_its_log(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue that runs 1 work at once, of a work whose state can't be written, as its
    record folder holds a folder where the new state.json goes, and a second work
    When the runner runs the queue
    Then the first runs no run, its log says why, the second runs and is done, and the queue holds
    no work."""
    double.answer(claude_double.DONE)
    run_at_once(1)
    shop = add_to_queue(work_dir, SHOP, 7)
    os.mkdir(os.path.join(shop, "state.json.new"))
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (cwds(double), log_of(shop), status_runs(api), queued()) == (
        [api_dir],
        (
            "23:00 overnight couldn't go on: IsADirectoryError: [Errno 21] Is a directory:"
            f" '{shop}/state.json.new'\n"
        ),
        ("done", 1),
        [],
    )


def test_a_runner_started_while_another_runs_runs_nothing(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner of a queue that runs 1 work at once, whose first work waits for its retry,
    with a second work behind it
    When another runner starts
    Then the other runs no work, and the second work still waits its turn."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    run_at_once(1)
    add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7)
    clock = Clock()
    seen: list[tuple[int, str]] = []

    def another_runner() -> None:
        # Once, as the first work waits for its retry, after its first run.
        if double.calls() and not seen:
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
    """Given a queue that runs 1 work at once, stopped while its first work ran, after 1 run in a
    conversation, with a second work waiting
    When a runner runs the queue
    Then the first work goes on by --resume in its conversation and is done after 2 runs, and
    then the second runs its prompt and is done after 1 run."""
    double.answer(claude_double.RESUMED, claude_double.DONE)
    run_at_once(1)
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
    def held_then_add() -> Iterator[queue.Queue]:
        monkeypatch.setattr(queue, "held", held)
        with held() as the_queue:
            yield the_queue
        added.append(add_to_queue(work_dir, SHOP, 7))
        runner.run(Clock().of_work())

    monkeypatch.setattr(queue, "held", held_then_add)

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(added[0])) == ([work_dir], ("done", 1))


def test_a_work_set_to_start_later_holds_back_no_work_after_it_that_can_start_now(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue of a work set to start at 04:30, and a work after it with no start time
    When the runner runs the queue at 23:00
    Then the second runs first, at 23:00, then the first at 04:30, each done, and the queue holds
    no work."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7, AT_0430)
    api = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (cwds(double), first_line(api), first_line(shop), queued()) == (
        [api_dir, work_dir],
        "23:00 run 1 started",
        "04:30 run 1 started",
        [],
    )


def test_where_no_work_can_start_the_runner_waits_for_the_next_start_time(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue of a work set to start at 04:30, and a work after it set to start at 01:00
    When the runner runs the queue at 23:00
    Then the second runs at 01:00, then the first at 04:30, each done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7, AT_0430)
    api = add_to_queue(api_dir, API, 7, AT_0100)

    runner.run(Clock().of_work())

    assert (cwds(double), first_line(api), first_line(shop)) == (
        [api_dir, work_dir],
        "01:00 run 1 started",
        "04:30 run 1 started",
    )


def test_works_whose_start_time_comes_at_once_run_in_the_order_added(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue that runs 1 work at once, of two works, each set to start at 01:00
    When the runner runs the queue at 23:00
    Then the first added runs at 01:00, then the second, once the first ends, each done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    run_at_once(1)
    shop = add_to_queue(work_dir, SHOP, 7, AT_0100)
    api = add_to_queue(api_dir, API, 7, AT_0100)

    runner.run(Clock().of_work())

    assert (cwds(double), first_line(shop), first_line(api)) == (
        [work_dir, api_dir],
        "01:00 run 1 started",
        "01:00 run 1 started",
    )


def test_a_work_added_while_the_runner_waits_for_a_start_time_runs_within_a_minute(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner that waits for the 04:30 start time of the one work in the queue
    When a work with no start time is added at 23:00
    Then the added work runs within a minute, at 23:01, then the first at 04:30, each done."""
    double.answer(claude_double.DONE, claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7, AT_0430)
    added: list[str] = []
    clock = Clock()

    def add_once() -> None:
        if not added:
            added.append(add_to_queue(api_dir, API, 7))

    clock.during_sleep = add_once

    runner.run(clock.of_work())

    assert (cwds(double), first_line(added[0]), first_line(shop)) == (
        [api_dir, work_dir],
        "23:01 run 1 started",
        "04:30 run 1 started",
    )


def test_a_work_whose_start_time_passed_while_the_queue_was_stopped_runs_at_once(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a stopped queue of a work set to start at 22:00 on 28 November
    When a runner runs the queue at 23:00 that day
    Then the work runs at once, at 23:00, not at 22:00 the next day, and is done."""
    double.answer(claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7, datetime(2026, 11, 28, 22, 0))

    runner.run(Clock().of_work())

    assert (first_line(shop), status_runs(shop)) == ("23:00 run 1 started", ("done", 1))


def test_a_stopped_queue_that_goes_on_before_a_works_start_time_starts_it_at_that_time(
    double: claude_double.Double, work_dir: str
) -> None:
    """Given a queue of a work set to start at 04:30 on 29 November, which stopped before then
    When a runner runs the queue at 02:00 that day, as the queue goes on
    Then the work starts at 04:30 that day, not at once and not a day later, and is done."""
    double.answer(claude_double.DONE)
    shop = add_to_queue(work_dir, SHOP, 7, AT_0430)
    clock = Clock()
    clock.time = datetime(2026, 11, 29, 2, 0)

    carried: list[tuple[datetime, list[str]]] = []

    runner.run(clock.of_work(), lambda record_dirs: carried.append((clock.now(), record_dirs)))

    assert (carried, status_runs(shop)) == (
        [(datetime(2026, 11, 29, 4, 30), [shop]), (datetime(2026, 11, 29, 4, 30), [])],
        ("done", 1),
    )


def test_a_work_whose_start_time_comes_while_its_count_of_works_run_starts_once_one_ends(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue that runs 1 work at once, of a work whose first run the usage limit stops at
    23:00, and a work set to start at 23:02
    When the runner runs the queue
    Then the first goes on at 23:05 and is done, and only then the second starts, at 23:05."""
    double.answer(claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    run_at_once(1)
    shop = add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7, datetime(2026, 11, 28, 23, 2))

    runner.run(Clock().of_work())

    assert (cwds(double), status_runs(shop), first_line(api)) == (
        [work_dir, work_dir, api_dir],
        ("done", 2),
        "23:05 run 1 started",
    )


def test_up_to_3_works_run_at_once_where_no_count_was_given(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a queue given no count, of four works in four folders, the first run of each of the
    first three stopped by the usage limit at 23:00
    When the runner runs the queue
    Then the first three start at 23:00, and the fourth starts at 23:05, once they go on and are
    done."""
    dirs = folders(str(tmp_path), 4)
    double.answer_in(dirs[0], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[1], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[2], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[3], claude_double.DONE)
    one, two, three, four = [add_to_queue(d, SHOP, 7) for d in dirs]

    runner.run(Clock().of_work())

    assert (first_line(one), first_line(two), first_line(three), first_line(four)) == (
        "23:00 run 1 started",
        "23:00 run 1 started",
        "23:00 run 1 started",
        "23:05 run 1 started",
    )


def test_the_queue_runs_as_many_works_at_once_as_its_count(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a queue that runs 2 works at once, of three works in three folders, the first run of
    each of the first two stopped by the usage limit at 23:00
    When the runner runs the queue
    Then the first two start at 23:00, and the third starts at 23:05, once they go on and are
    done."""
    dirs = folders(str(tmp_path), 3)
    double.answer_in(dirs[0], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[1], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[2], claude_double.DONE)
    run_at_once(2)
    one, two, three = [add_to_queue(d, SHOP, 7) for d in dirs]

    runner.run(Clock().of_work())

    assert (first_line(one), first_line(two), first_line(three)) == (
        "23:00 run 1 started",
        "23:00 run 1 started",
        "23:05 run 1 started",
    )


def test_waiting_works_start_as_running_ones_end_in_the_order_added(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a queue that runs 2 works at once, of four works in four folders: the first done at
    23:05 after a stop, the second at 23:15 after two, the third at 23:05 after a stop, and the
    fourth after 1 run
    When the runner runs the queue
    Then the first two start at 23:00, the third at 23:05 as the first ends, and the fourth at
    23:10 as the third ends, each done."""
    dirs = folders(str(tmp_path), 4)
    double.answer_in(dirs[0], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[1], claude_double.LIMIT, claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[2], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[3], claude_double.DONE)
    run_at_once(2)
    one, two, three, four = [add_to_queue(d, SHOP, 7) for d in dirs]

    runner.run(Clock().of_work())

    assert (
        (first_line(one), first_line(two), first_line(three), first_line(four)),
        (status_runs(one), status_runs(two), status_runs(three), status_runs(four)),
    ) == (
        (
            "23:00 run 1 started",
            "23:00 run 1 started",
            "23:05 run 1 started",
            "23:10 run 1 started",
        ),
        (("done", 2), ("done", 3), ("done", 2), ("done", 1)),
    )


def test_a_work_in_the_folder_of_a_running_work_starts_once_that_ends(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue given no count, of a work whose first run the usage limit stops at 23:00, a
    second work in its folder, and a third in another
    When the runner runs the queue
    Then the second starts at 23:05, once the first goes on and is done, and is done."""
    double.answer_in(work_dir, claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    double.answer_in(api_dir, claude_double.DONE)
    add_to_queue(work_dir, SHOP, 7)
    second = add_to_queue(work_dir, SHOP, 7)
    add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (first_line(second), status_runs(second)) == ("23:05 run 1 started", ("done", 1))


def test_a_work_waiting_for_its_folder_holds_back_no_work_after_it_in_another_folder(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue given no count, of a work whose first run the usage limit stops at 23:00, a
    second work in its folder, and a third in another
    When the runner runs the queue
    Then the third starts at 23:00, as the second waits, and is done."""
    double.answer_in(work_dir, claude_double.LIMIT, claude_double.RESUMED, claude_double.DONE)
    double.answer_in(api_dir, claude_double.DONE)
    add_to_queue(work_dir, SHOP, 7)
    add_to_queue(work_dir, SHOP, 7)
    third = add_to_queue(api_dir, API, 7)

    runner.run(Clock().of_work())

    assert (first_line(third), status_runs(third)) == ("23:00 run 1 started", ("done", 1))


def test_a_work_whose_start_time_comes_while_fewer_than_its_count_run_starts_then(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a queue given no count, of a work whose first run the usage limit stops at 23:00, and
    a work set to start at 23:02
    When the runner runs the queue
    Then the second starts at 23:02, as the first waits for its retry, and is done."""
    double.answer_in(work_dir, claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(api_dir, claude_double.DONE)
    add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7, datetime(2026, 11, 28, 23, 2))

    runner.run(Clock().of_work())

    assert (first_line(api), status_runs(api)) == ("23:02 run 1 started", ("done", 1))


def test_a_count_given_while_the_queue_runs_holds_for_the_works_after_it(
    double: claude_double.Double, work_dir: str, api_dir: str
) -> None:
    """Given a runner of a queue that runs 1 work at once, whose first work waits for its retry
    after the usage limit at 23:00, with a second work behind it
    When the queue is given a count of 2 at 23:00
    Then the second starts within a minute, at 23:01, and is done."""
    double.answer_in(work_dir, claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(api_dir, claude_double.DONE)
    run_at_once(1)
    add_to_queue(work_dir, SHOP, 7)
    api = add_to_queue(api_dir, API, 7)
    clock = Clock()
    clock.during_sleep = lambda: run_at_once(2)

    runner.run(clock.of_work())

    assert (first_line(api), status_runs(api)) == ("23:01 run 1 started", ("done", 1))


def test_a_count_lowered_below_the_works_running_starts_no_work_until_fewer_run(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a runner of a queue given no count, of four works in four folders, the first three
    running after the usage limit stopped each at 23:00, the first two done at 23:05 and the third
    at 23:15
    When the queue is given a count of 1 at 23:00
    Then the fourth starts at 23:15, once none of the three runs, and is done."""
    dirs = folders(str(tmp_path), 4)
    double.answer_in(dirs[0], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[1], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[2], claude_double.LIMIT, claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[3], claude_double.DONE)
    *_, four = [add_to_queue(d, SHOP, 7) for d in dirs]
    clock = Clock()
    clock.during_sleep = lambda: run_at_once(1)

    runner.run(clock.of_work())

    assert (first_line(four), status_runs(four)) == ("23:15 run 1 started", ("done", 1))


def test_a_stopped_queue_goes_on_with_as_many_works_at_once_as_it_was_given(
    double: claude_double.Double, tmp_path: Any
) -> None:
    """Given a queue that runs 2 works at once, stopped while its first work ran, after 1 run in a
    conversation, with two works waiting
    When a runner runs the queue, and the usage limit stops the first two at 23:00
    Then the first goes on by --resume in its conversation, beside the second, from 23:00, the
    third starts at 23:05 as the second ends, and each runs no run twice and is done."""
    dirs = folders(str(tmp_path), 3)
    double.answer_in(dirs[0], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[1], claude_double.LIMIT, claude_double.RESUMED)
    double.answer_in(dirs[2], claude_double.DONE)
    run_at_once(2)
    one, two, three = [add_to_queue(d, SHOP, 7) for d in dirs]
    record.write(one, record.State("running", dirs[0], SESSION_ID, 1))

    runner.run(Clock().of_work())

    assert (
        (first_line(one), first_line(two), first_line(three)),
        (asked_in(double, dirs[0]), asked_in(double, dirs[1]), asked_in(double, dirs[2])),
        (status_runs(one), status_runs(two), status_runs(three)),
    ) == (
        ("23:00 run 2 started", "23:00 run 1 started", "23:05 run 1 started"),
        (["--resume", "--resume"], ["--session-id", "--resume"], ["--session-id"]),
        (("done", 3), ("done", 2), ("done", 1)),
    )


def asked_in(double: claude_double.Double, work_dir: str) -> list[str]:
    """How each run in `work_dir` was asked of claude, in order: by --session-id, a new
    conversation, or --resume, one that goes on."""
    return [call["args"][-2] for call in double.calls() if call["cwd"] == work_dir]


def status_runs(record_dir: str) -> tuple[str, int]:
    state = state_of(record_dir)
    return state["status"], state["runs"]


def queued() -> list[queue.Entry]:
    with queue.held() as held:
        return list(held.entries)
