"""The queue's file and who may change it at a time: the works that wait their turn or run, in the
order added and with no limit on their number, each with its start time, kept apart from the
session that adds them, so that a stopped queue picks up from it with each work's start time, and
the works that a night doesn't reach still wait in it."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass
from datetime import datetime
from typing import Any

from overnight import record, work

# The queue's file, and the file whose lock lets one holder at a time read and change it, so that a
# work added as the runner looks at the queue is neither lost nor missed. The lock lies apart from
# the queue's file, as each change replaces that file whole.
_QUEUE = "queue.json"
_LOCK = "queue.lock"


@dataclass(frozen=True)
class Entry:
    """A work in the queue: its `record_dir`, the record folder that record.start made, the `work`
    to carry, and its `start_time`, the moment in the computer's local time from which it may
    start, or None where it may start as soon as its turn comes."""

    record_dir: str
    work: work.Work
    start_time: datetime | None = None

    def has_come(self, now: datetime) -> bool:
        """Whether the work may start at `now`: it has no start time, or its start time is `now` or
        before."""
        return self.start_time is None or self.start_time <= now


@contextmanager
def held() -> Iterator[list[Entry]]:
    """Holds the queue, waiting while another holder has it, and gives its works, however many, in
    the order added, or [] where none was added, to read and change in place. Once the block ends,
    the queue holds the list as the block left it, and the next holder gets it; where the block
    raises, the queue stays as it was."""
    folder = record.folder()
    with open(os.path.join(folder, _LOCK), "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = os.path.join(folder, _QUEUE)
        entries = _read(path)
        yield entries
        record.write_whole(path, [_written(entry) for entry in entries])


def _read(path: str) -> list[Entry]:
    """The works that the queue's file at `path` holds, or [] where there's no file yet."""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [_entry(entry) for entry in json.load(f)]


def _written(entry: Entry) -> dict[str, Any]:
    """`entry` as the queue's file holds it, its start time as ISO 8601 text, or null."""
    start_time = None if entry.start_time is None else entry.start_time.isoformat()
    return {"record_dir": entry.record_dir, "work": asdict(entry.work), "start_time": start_time}


def _entry(written: dict[str, Any]) -> Entry:
    """The entry that `written`, as _written gave it, holds."""
    text = written["start_time"]
    start_time = None if text is None else datetime.fromisoformat(text)
    return Entry(written["record_dir"], work.Work(**written["work"]), start_time)
