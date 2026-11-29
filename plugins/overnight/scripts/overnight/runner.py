"""Which work of the queue runs when: one runner at a time carries the queue's works one after
another, each once the one before ends, done or failed, taking in the order added the first whose
start time has come, and waiting for the next start time where none has, until the queue holds no
work."""

from __future__ import annotations

import fcntl
import os
from collections.abc import Callable
from datetime import timedelta

from overnight import queue, record, work

# The file whose lock the one runner holds while it runs the queue, which the system lets go of
# once the runner's process ends, however it ends, so that a stopped queue gets a runner again.
_LOCK = "runner.lock"
# The longest that the runner waits for a start time before it looks at the queue again, so that a
# work added meanwhile that can start now starts within it.
_LOOK_AGAIN = timedelta(minutes=1)


def run(clock: work.Clock, starting: Callable[[str], None] = lambda record_dir: None) -> None:
    """Runs the queue where no other runner runs it, else returns at once and runs nothing: carries
    by work.carry with `clock`, calling `starting` with its record folder first, the first work in
    the order added whose start time has come by `clock`, so that a work set to start later holds
    back none after it, and drops it from the queue once it has ended, done or failed, then takes
    the next, until the queue holds no work. Where no work's start time has come, sleeps by `clock`
    until the next start time, a minute at most at a time, and looks at the queue again, so that a
    work added meanwhile that can start now starts within a minute. A work that has ended already,
    as when the queue stopped as it ended, is dropped without running again. A work added at any
    moment before the runner finds the queue empty runs, and one added after it has a new runner
    run it, as the runner lets go of its lock before another holder can get the queue."""
    # The lock is let go of by hand, not by a `with`, as the runner lets go of it inside the held
    # queue, below.
    lock = open(os.path.join(record.folder(), _LOCK), "a", encoding="utf-8")  # noqa: SIM115
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        lock.close()
        return
    # TODO: how many run at once: the runner carries up to that many works at once, each from the
    # queue's head in turn, in place of one.
    while True:
        with queue.held() as entries:
            entries[:] = [entry for entry in entries if not record.read(entry.record_dir).ended]
            if not entries:
                # The runner's lock goes before the queue's, so that a work added right after
                # finds no runner, and the runner that its command starts runs it.
                lock.close()
                return
            now = clock.now()
            come = [entry for entry in entries if entry.has_come(now)]
            start_times = [e.start_time for e in entries if e.start_time is not None]
        if not come:
            clock.sleep(min(min(start_times) - now, _LOOK_AGAIN).total_seconds())
            continue
        starting(come[0].record_dir)
        work.carry(come[0].record_dir, come[0].work, clock)


def main() -> None:
    """Runs the queue, as the command's own process for it does, with the system's clock, and with
    the process's errors written to the log of the work it carries, as the README promises the
    morning's state and log."""
    run(work.Clock(), _errors_to_log)


def _errors_to_log(record_dir: str) -> None:
    """Has the process's stderr go to the end of the log in the work's `record_dir`."""
    with open(os.path.join(record_dir, record.LOG), "a", encoding="utf-8") as log:
        os.dup2(log.fileno(), 2)
