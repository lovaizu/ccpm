"""Which works of the queue run when: one runner at a time carries up to the queue's count of works
at once, each in a thread of its own, starting in the order added each waiting work whose start
time has come and in whose folder no work runs, once fewer than the count run, and waiting for the
next start time where none can start, until the queue holds no work."""

from __future__ import annotations

import contextlib
import fcntl
import io
import os
import sys
import threading
from collections.abc import Callable
from datetime import datetime, timedelta

from overnight import queue, record, work

# The file whose lock the one runner holds while it runs the queue, which the system lets go of
# once the runner's process ends, however it ends, so that a stopped queue gets a runner again.
_LOCK = "runner.lock"
# The longest that the runner waits before it looks at the queue again, so that a work added
# meanwhile, or a count given meanwhile, that lets a work start now starts within it.
_LOOK_AGAIN = timedelta(minutes=1)


def startable(
    entries: list[queue.Entry], jobs: int, running: list[queue.Entry], now: datetime
) -> list[queue.Entry]:
    """The works of `entries` that start at `now` beside `running`, the works that run, in the
    order added: each whose start time has come by `now`, and in whose folder neither a running
    work nor one picked before it runs, so that no running work starts again, until `jobs` works
    run. Gives [] where `jobs` or more run."""
    picked: list[queue.Entry] = []
    dirs = {entry.work.dir for entry in running}
    for entry in entries:
        if len(running) + len(picked) >= jobs:
            break
        if entry.work.dir not in dirs and entry.has_come(now):
            picked.append(entry)
            dirs.add(entry.work.dir)
    return picked


def run(
    clock: work.Clock, carrying: Callable[[list[str]], None] = lambda record_dirs: None
) -> None:
    """Runs the queue where no other runner runs it, else returns at once and runs nothing: carries
    by work.carry with `clock`, each in a thread of its own, the works that startable gives, by the
    queue's count, as the queue holds it each time the runner looks, and drops each from the queue
    once its carrying has returned, done or failed, even where its record couldn't be written,
    until the queue holds no work. Looks at the queue again as soon as a work ends, at the next
    start time, or a minute after it looked, whichever comes first, so that a work added meanwhile
    that can start now starts within a minute. Calls `carrying` with the record folders of the
    works it carries, in the order they started, each time one starts or ends. A work that has
    ended already, as when the queue stopped as it ended, is dropped without running again. A work
    added at any moment before the runner finds the queue empty runs, and one added after it has a
    new runner run it, as the runner lets go of its lock before another holder can get the queue.
    Returns once the carrying of each work has returned."""
    # The lock is let go of by hand, not by a `with`, as the runner lets go of it inside the held
    # queue, below.
    lock = open(os.path.join(record.folder(), _LOCK), "a", encoding="utf-8")  # noqa: SIM115
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        lock.close()
        return
    carriers = _Carriers(clock)
    while True:
        with queue.held() as held:
            before = carriers.record_dirs()
            returned = carriers.drop_ended()
            held.entries[:] = [
                e for e in held.entries if e.record_dir not in returned and not carriers.over(e)
            ]
            now = clock.now()
            for entry in startable(held.entries, held.jobs, carriers.running(), now):
                carriers.start(entry)
            if carriers.record_dirs() != before:
                carrying(carriers.record_dirs())
            if not held.entries:
                # The runner's lock goes before the queue's, so that a work added right after
                # finds no runner, and the runner that its command starts runs it.
                lock.close()
                break
            wait = _until_next_look(held.entries, carriers.running(), now)
        clock.wait(carriers.ended, wait.total_seconds())


class _Carriers:
    """The threads that carry the runner's works, each one work, with what each tells the runner as
    its work ends."""

    def __init__(self, clock: work.Clock) -> None:
        self._clock = clock
        # The works carried, by their record folders, in the order they started.
        self._carried: dict[str, queue.Entry] = {}
        # The record folders of the works whose carrying has returned, which the runner hasn't
        # dropped yet, and the event that wakes the runner as one returns.
        self._returned: list[str] = []
        self._lock = threading.Lock()
        self.ended = threading.Event()

    def start(self, entry: queue.Entry) -> None:
        self._carried[entry.record_dir] = entry
        # A daemon thread, so that what stops the runner's process, such as a signal, stops it.
        threading.Thread(target=self._carry, args=(entry,), daemon=True).start()

    def drop_ended(self) -> list[str]:
        """Forgets each work whose carrying has returned, and gives their record folders, as each
        has ended, whether or not its record could say so."""
        self.ended.clear()
        with self._lock:
            returned, self._returned = self._returned, []
        for record_dir in returned:
            del self._carried[record_dir]
        return returned

    def running(self) -> list[queue.Entry]:
        return list(self._carried.values())

    def record_dirs(self) -> list[str]:
        return list(self._carried)

    def over(self, entry: queue.Entry) -> bool:
        """Whether `entry` has ended, done or failed, and isn't carried, as a carried work counts
        until its carrying returns."""
        return entry.record_dir not in self._carried and record.read(entry.record_dir).ended

    def _carry(self, entry: queue.Entry) -> None:
        # Where even the work's failure can't be recorded, as on a full disk, nothing can say it,
        # and the work's place and folder go to the next works all the same.
        with contextlib.suppress(OSError):
            work.carry(entry.record_dir, entry.work, self._clock)
        with self._lock:
            self._returned.append(entry.record_dir)
        self.ended.set()


def _until_next_look(
    entries: list[queue.Entry], running: list[queue.Entry], now: datetime
) -> timedelta:
    """How long the runner waits, unless a work ends first: until the next start time of a work
    that doesn't run yet, a minute at most."""
    start_times = [entry.start_time for entry in entries if entry not in running]
    later = [start - now for start in start_times if start is not None and start > now]
    return min([*later, _LOOK_AGAIN])


def main() -> None:
    """Runs the queue, as the command's own process for it does, with the system's clock, and with
    the process's errors written to the log of each work it carries, as the README promises the
    morning's state and log."""
    run(work.Clock(), _errors_to_logs)


def _errors_to_logs(record_dirs: list[str]) -> None:
    """Has the process's errors go to the end of the log in each of the works' `record_dirs`, or,
    where there are none, where the process's stderr goes."""
    sys.stderr = _Logs(record_dirs) if record_dirs else sys.__stderr__


class _Logs(io.TextIOBase):
    """A stream that writes the text it's given at the end of the log in each of `record_dirs`, at
    once."""

    def __init__(self, record_dirs: list[str]) -> None:
        super().__init__()
        self._record_dirs = record_dirs

    def write(self, text: str) -> int:
        for record_dir in self._record_dirs:
            with open(os.path.join(record_dir, record.LOG), "a", encoding="utf-8") as log:
                log.write(text)
        return len(text)
