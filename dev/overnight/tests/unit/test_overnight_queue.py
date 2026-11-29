"""The cases of the queue's file and who may change it at a time, with how many works it runs at
once, which support the cases of the queue's runner in test_overnight_runner.py and of the
`overnight` command in test_overnight_command.py."""

from __future__ import annotations

import threading
import time
from datetime import datetime

from overnight import queue, work

SHOP = queue.Entry(
    "/home/you/.local/state/overnight/20261128-230012",
    work.Work("/home/you/work/shop", "Read,Edit,Bash(pytest:*)", "Move the tests to pytest", 7),
)
API = queue.Entry(
    "/home/you/.local/state/overnight/20261128-230131",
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


def test_a_queue_keeps_the_count_given_for_the_works_after_it() -> None:
    """Given a queue given a count of 1 and then a work
    When overnight holds the queue again
    Then it runs 1 work at once, and holds the work."""
    with queue.held() as held:
        held.jobs = 1
    with queue.held() as held:
        held.entries.append(SHOP)

    with queue.held() as held:
        assert (held.jobs, held.entries) == (1, [SHOP])


def test_works_added_are_held_in_the_order_added() -> None:
    """Given a work added to the queue, and then another
    When overnight holds the queue again
    Then it holds both works, each with its record folder, folder, tools, prompt, retries, and start
    time or none, in the order added."""
    with queue.held() as held:
        held.entries.append(SHOP)
    with queue.held() as held:
        held.entries.append(API)

    with queue.held() as held:
        assert held.entries == [SHOP, API]


def test_a_second_holder_waits_until_the_first_lets_go() -> None:
    """Given the queue held while another holder asks for it
    When the first holder adds a work and lets go
    Then the second holder gets the queue with that work, and its own work goes after it."""

    def add_api() -> None:
        with queue.held() as held:
            held.entries.append(API)

    second = threading.Thread(target=add_api)
    with queue.held() as held:
        second.start()
        time.sleep(0.2)
        held.entries.append(SHOP)
    second.join()

    with queue.held() as held:
        assert held.entries == [SHOP, API]
