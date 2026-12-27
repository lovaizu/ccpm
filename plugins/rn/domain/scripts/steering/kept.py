from __future__ import annotations

import fcntl
import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import form
from place import WorkPlace

from steering import older
from steering.record import Steering


def held(work: WorkPlace, schemas: str) -> Steering:
    return form.held(
        work.steering, os.path.join(schemas, "steering.schema.json"), "the steering", older.read
    )


@contextmanager
def one_writer_at_a_time(work: WorkPlace) -> Iterator[None]:
    folder = os.open(work.folder, os.O_RDONLY)
    try:
        fcntl.flock(folder, fcntl.LOCK_EX)
        yield
    finally:
        os.close(folder)


def written(work: WorkPlace, steering: Steering) -> None:
    replaced_whole(work.steering, steering)


def replaced_whole(path: str, record: dict[str, Any]) -> None:
    writing = f"{path}.writing"
    with open(writing, "w", encoding="utf-8") as f:
        json.dump(record, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(writing, path)
