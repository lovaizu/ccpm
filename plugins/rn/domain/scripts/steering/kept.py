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
from steering.pending import with_fact


def held(work: WorkPlace, schemas: str) -> Steering:
    steering = form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )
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
    folder = os.open(work.folder, os.O_RDONLY)
    try:
        fcntl.flock(folder, fcntl.LOCK_EX)
        yield
    finally:
        os.close(folder)


def written(work: WorkPlace, steering: Steering) -> None:
    written_at(work.steering, steering)


def written_at(path: str, record: dict[str, Any]) -> None:
    writing = f"{path}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        json.dump(record, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(writing, path)
