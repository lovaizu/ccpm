"""How the work's records are kept on disk: the steering read into this rn's form, and each record
written whole and alone, so that no write undoes another's."""

from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import form
from place import WorkPlace

from steering import designing, older, rounds
from steering.designing import Steering
from steering.record import with_fact


def held(work: WorkPlace, schemas: str) -> Steering:
    steering = form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )
    # An older rn named no needs, which only a plan names now, so a task that isn't under way
    # would wait with nothing to ask for the plan. By the records, not the version, as the version
    # rises only at a release.
    unnamed = any(
        "needs" not in each and not rounds.begun(work, each["id"]) for each in steering["tasks"]
    )
    if unnamed and "asked" not in steering:
        steering = with_fact(steering, "some tasks name no needs yet")
    undesigned = "purpose" in steering and not designing.stands(steering) and steering["tasks"]
    if undesigned and not designing.is_open(steering):
        return designing.with_fact(steering, designing.NONE_YET)
    return steering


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
    written_at(work.steering, steering)


def written_at(path: str, record: dict[str, Any]) -> None:
    # Whole at each moment, as a read that takes no lock, such as `due`, may come part way.
    writing = f"{path}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        json.dump(record, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(writing, path)
