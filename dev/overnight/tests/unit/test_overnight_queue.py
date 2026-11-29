"""The cases of the queue's file and who may change it at a time, with how many works it runs at
once, which support the cases of the queue's runner in test_overnight_runner.py and of the
`overnight` command in test_overnight_command.py."""

from __future__ import annotations

import shutil
import threading
import time
from datetime import datetime

import pytest
from overnight import queue, record, work


@pytest.fixture
def shop() -> queue.Entry:
    """A work with no start time, whose record folder record.start made."""
    return queue.Entry(
        record.start(datetime(2026, 11, 28, 23, 0, 12), "/home/you/work/shop"),
        work.Work("/home/you/work/shop", "Read,Edit,Bash(pytest:*)", "Move the tests to pytest", 7),
    )


@pytest.fixture
def api() -> queue.Entry:
    """A work set to start at 04:30, whose record folder record.start made."""
    return queue.Entry(
        record.start(datetime(2026, 11, 28, 23, 1, 31), "/home/you/work/api"),
        work.Work("/home/you/work/api", "Read,Edit,Bash(mypy:*)", "Add type hints to src/", 3),
        datetime(2026, 11, 29, 4, 30),
    )


def test_a_queue_that_no_work_was_added_to_holds_no_work() -> None:
    """Given no work added yet
    When overnight holds the queue
    Then it holds no work."""
    with queue.held() as held:
        assert held.entries == []


def test_a_queue_given_no_count_runs_3_works_at_once() -> None:
    """Given a queue that no count was given
    When overnight holds the queue
    Then it runs 3 works at once."""
    with queue.held() as held:
        assert held.jobs == 3


def test_a_queue_keeps_the_count_given_for_the_works_after_it(shop: queue.Entry) -> None:
    """Given a queue given a count of 1 and then a work
    When overnight holds the queue again
    Then it runs 1 work at once, and holds the work."""
    with queue.held() as held:
        held.jobs = 1
    with queue.held() as held:
        held.entries.append(shop)

    with queue.held() as held:
        assert (held.jobs, held.entries) == (1, [shop])


def test_works_added_are_held_in_the_order_added(shop: queue.Entry, api: queue.Entry) -> None:
    """Given a work added to the queue, and then another
    When overnight holds the queue again
    Then it holds both works, each with its record folder, folder, tools, prompt, retries, and start
    time or none, in the order added."""
    with queue.held() as held:
        held.entries.append(shop)
    with queue.held() as held:
        held.entries.append(api)

    with queue.held() as held:
        assert held.entries == [shop, api]


def test_a_second_holder_waits_until_the_first_lets_go(shop: queue.Entry, api: queue.Entry) -> None:
    """Given the queue held while another holder asks for it
    When the first holder adds a work and lets go
    Then the second holder gets the queue with that work, and its own work goes after it."""

    def add_api() -> None:
        with queue.held() as held:
            held.entries.append(api)

    second = threading.Thread(target=add_api)
    with queue.held() as held:
        second.start()
        time.sleep(0.2)
        held.entries.append(shop)
    second.join()

    with queue.held() as held:
        assert held.entries == [shop, api]


def test_a_work_whose_record_folder_is_gone_is_dropped_from_the_queue(
    shop: queue.Entry, api: queue.Entry
) -> None:
    """Given a queue of two works, the first of whose record folder the user deleted to call the
    work off
    When overnight holds the queue
    Then it holds the second work alone."""
    with queue.held() as held:
        held.entries += [shop, api]
    shutil.rmtree(shop.record_dir)

    with queue.held() as held:
        assert held.entries == [api]
