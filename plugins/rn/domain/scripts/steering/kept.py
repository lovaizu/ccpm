"""How the work's steering lands on disk: whole, and alone, so that no write undoes another's."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager

from place import WorkPlace

from steering.record import Steering


@contextmanager
def alone(work: WorkPlace) -> Iterator[None]:
    # The orchestrator's write and the ends of roles of different tasks come at the same moment, and
    # each writes back the whole steering and closed tasks it read, so the later would undo the
    # earlier's. The lock is on the work's folder itself, as a lock file in it would go into the
    # pull request with the work.
    folder = os.open(work.folder, os.O_RDONLY)
    try:
        fcntl.flock(folder, fcntl.LOCK_EX)
        yield
    finally:
        os.close(folder)


def written(work: WorkPlace, steering: Steering) -> None:
    with open(work.steering, "w", encoding="utf-8") as f:
        json.dump(steering, f, indent=2, ensure_ascii=False)
        f.write("\n")
