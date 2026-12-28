from __future__ import annotations

import fcntl
import io
import os
import sys
import threading
from collections.abc import Callable
from datetime import datetime, timedelta

from overnight import queue, record, work

_ONE_RUNNER_LOCK = "runner.lock"
_LONGEST_WAIT_TO_SEE_ADDED_WORKS_AND_COUNTS = timedelta(minutes=1)


def startable(
    entries: list[queue.Entry], jobs: int, running: list[queue.Entry], now: datetime
) -> list[queue.Entry]:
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
    runner_lock = open(os.path.join(record.folder(), _ONE_RUNNER_LOCK), "a", encoding="utf-8")  # noqa: SIM115
    try:
        fcntl.flock(runner_lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        runner_lock.close()
        return
    carriers = _Carriers(clock)
    while True:
        with queue.held() as held:
            before = carriers.record_dirs()
            carriers.drop_ended()
            held.entries[:] = [e for e in held.entries if not carriers.over(e)]
            now = clock.now()
            for entry in startable(held.entries, held.jobs, carriers.running(), now):
                carriers.start(entry)
            if carriers.record_dirs() != before:
                carrying(carriers.record_dirs())
            if not held.entries:
                runner_lock.close()
                break
            wait = _until_next_look(held.entries, carriers.running(), now)
        clock.wait_seconds(carriers.ended, wait.total_seconds())


class _Carriers:
    def __init__(self, clock: work.Clock) -> None:
        self._clock = clock
        self._carried: dict[str, queue.Entry] = {}
        self._returned: list[str] = []
        self._lock = threading.Lock()
        self.ended = threading.Event()

    def start(self, entry: queue.Entry) -> None:
        self._carried[entry.record_dir] = entry
        threading.Thread(target=self._carry, args=(entry,), daemon=True).start()

    def drop_ended(self) -> None:
        self.ended.clear()
        with self._lock:
            returned, self._returned = self._returned, []
        for record_dir in returned:
            del self._carried[record_dir]

    def running(self) -> list[queue.Entry]:
        return list(self._carried.values())

    def record_dirs(self) -> list[str]:
        return list(self._carried)

    def over(self, entry: queue.Entry) -> bool:
        return entry.record_dir not in self._carried and record.read(entry.record_dir).ended

    def _carry(self, entry: queue.Entry) -> None:
        work.carry(entry.record_dir, entry.work, self._clock)
        with self._lock:
            self._returned.append(entry.record_dir)
        self.ended.set()


def _until_next_look(
    entries: list[queue.Entry], running: list[queue.Entry], now: datetime
) -> timedelta:
    start_times = [entry.start_time for entry in entries if entry not in running]
    later = [start - now for start in start_times if start is not None and start > now]
    return min([*later, _LONGEST_WAIT_TO_SEE_ADDED_WORKS_AND_COUNTS])


def main() -> None:
    run(work.Clock(), _send_errors_to_logs_of_carried_works)


def _send_errors_to_logs_of_carried_works(record_dirs: list[str]) -> None:
    sys.stderr = _Logs(record_dirs) if record_dirs else sys.__stderr__


class _Logs(io.TextIOBase):
    def __init__(self, record_dirs: list[str]) -> None:
        super().__init__()
        self._record_dirs = record_dirs

    def write(self, text: str) -> int:
        for record_dir in self._record_dirs:
            with open(os.path.join(record_dir, record.LOG), "a", encoding="utf-8") as log:
                log.write(text)
        return len(text)
