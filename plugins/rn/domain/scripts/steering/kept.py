"""How the work's steering is kept on disk: read into this rn's form, and written whole and alone,
so that no write undoes another's."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager

import form
from place import WorkPlace

from steering import lasting, older
from steering.record import Steering


def held(work: WorkPlace, schemas: str) -> Steering:
    return form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )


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
    # Whole at each moment, as a read that takes no lock, such as `due`, may come part way.
    writing = f"{work.steering}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        json.dump(steering, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(writing, work.steering)
    # Each write that moves the flow to its end passes here, whether an aim's, a mark's, or a
    # role's end.
    lasting.removed_at_end(work, steering["flow"])
