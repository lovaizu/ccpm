"""The queue's file and who may change it at a time. The queue is kept apart from the session that
adds its works, so that a stopped queue picks up from it, and the works that a night doesn't reach
still wait in it."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass, field
from datetime import datetime
from typing import Any

from overnight import record, work

# The queue's file, and the file whose lock lets one holder at a time read and change it, so that a
# work added as the runner looks at the queue is neither lost nor missed. The lock lies apart from
# the queue's file, as each change replaces that file whole.
_QUEUE = "queue.json"
_LOCK = "queue.lock"
# How many works run at once where the user never gave `--jobs`: 3 carry more of a night's works
# by morning than one, while few enough share one usage limit, as overnight's README says.
JOBS = 3


@dataclass(frozen=True)
class Entry:
    """A work in the queue, with the record folder that record.start made for it, and a
    `start_time` in the computer's local time, or None where it starts as soon as its turn comes."""

    record_dir: str
    work: work.Work
    start_time: datetime | None = None

    def has_come(self, now: datetime) -> bool:
        return self.start_time is None or self.start_time <= now


@dataclass
class Queue:
    """The queue as its holder has it: the `entries` in the order added, and how many of them
    run at once."""

    entries: list[Entry] = field(default_factory=list)
    jobs: int = JOBS


@contextmanager
def held() -> Iterator[Queue]:
    """Waits while another holder has the queue, then gives it to change in place. The queue keeps
    what the block leaves, or stays as it was where the block raises."""
    folder = record.folder()
    with open(os.path.join(folder, _LOCK), "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = os.path.join(folder, _QUEUE)
        queue = _read(path)
        yield queue
        works = [_written(entry) for entry in queue.entries]
        record.write_whole(path, {"jobs": queue.jobs, "works": works})


def _read(path: str) -> Queue:
    if not os.path.exists(path):
        return Queue()
    with open(path, encoding="utf-8") as f:
        written = json.load(f)
    return Queue([_entry(entry) for entry in written["works"]], written["jobs"])


def _written(entry: Entry) -> dict[str, Any]:
    start_time = None if entry.start_time is None else entry.start_time.isoformat()
    return {"record_dir": entry.record_dir, "work": asdict(entry.work), "start_time": start_time}


def _entry(written: dict[str, Any]) -> Entry:
    text = written["start_time"]
    start_time = None if text is None else datetime.fromisoformat(text)
    return Entry(written["record_dir"], work.Work(**written["work"]), start_time)
