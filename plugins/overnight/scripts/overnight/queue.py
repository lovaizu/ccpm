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

_QUEUE = "queue.json"
_NEVER_REPLACED_LOCK = "queue.lock"
JOBS = 3


@dataclass(frozen=True)
class Entry:
    record_dir: str
    work: work.Work
    start_time: datetime | None = None

    def has_come(self, now: datetime) -> bool:
        return self.start_time is None or self.start_time <= now


@dataclass
class Queue:
    entries: list[Entry] = field(default_factory=list)
    jobs: int = JOBS


@contextmanager
def held() -> Iterator[Queue]:
    folder = record.folder()
    with open(os.path.join(folder, _NEVER_REPLACED_LOCK), "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = os.path.join(folder, _QUEUE)
        queue = _read(path)
        yield queue
        works = [_written(entry) for entry in queue.entries]
        record.replace_json_atomically(path, {"jobs": queue.jobs, "works": works})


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
