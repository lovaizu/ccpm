"""The queue's file and who may change it at a time: the works that wait their turn or run, in the
order added, kept apart from the session that adds them, so that a stopped queue picks up from
it."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass

from overnight import record, work

# The queue's file, and the file whose lock lets one holder at a time read and change it, so that a
# work added as the runner looks at the queue is neither lost nor missed. The lock lies apart from
# the queue's file, as each change replaces that file whole.
_QUEUE = "queue.json"
_LOCK = "queue.lock"
# TODO: a queue of any number: how the queue holds any number of works, more than one night's limit
# lets run, as its own task makes it.


@dataclass(frozen=True)
class Entry:
    """A work in the queue: its `record_dir`, the record folder that record.start made, and the
    `work` to carry."""

    # TODO: a start time: the time the work starts at, or right away where the user gives none.
    record_dir: str
    work: work.Work


@contextmanager
def held() -> Iterator[list[Entry]]:
    """Holds the queue, waiting while another holder has it, and gives its works in the order
    added, or [] where none was added, to read and change in place. Once the block ends, the queue
    holds the list as the block left it, and the next holder gets it; where the block raises, the
    queue stays as it was."""
    folder = record.folder()
    with open(os.path.join(folder, _LOCK), "a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        path = os.path.join(folder, _QUEUE)
        entries = _read(path)
        yield entries
        with open(path + ".new", "w", encoding="utf-8") as f:
            json.dump([asdict(entry) for entry in entries], f, indent=2)
            f.write("\n")
        os.replace(path + ".new", path)


def _read(path: str) -> list[Entry]:
    """The works that the queue's file at `path` holds, or [] where there's no file yet."""
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [Entry(entry["record_dir"], work.Work(**entry["work"])) for entry in json.load(f)]
