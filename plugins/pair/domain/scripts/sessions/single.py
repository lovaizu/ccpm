"""That one process of a kind runs on a computer at a time, held by a file with its process's id."""

from __future__ import annotations

import contextlib
import os
from collections.abc import Iterator

from records.fault import Refused

Kind = str
"""`wait` or `watch`."""

_FOLDER = "locks"


@contextlib.contextmanager
def held(data: str, kind: Kind) -> Iterator[None]:
    path = os.path.join(data, _FOLDER, f"{kind}.pid")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    holder = _holder(path)
    if holder is not None:
        raise Refused(
            f"a {kind} runs on this computer already, as process {holder}: there is one at a time,"
            " and pair's conversation runs it."
        )
    with open(path, "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))
    try:
        yield
    finally:
        os.remove(path)


def _holder(path: str) -> int | None:
    """The process that holds the file, or none where there is no file or its process is gone."""
    try:
        with open(path, encoding="utf-8") as f:
            pid = int(f.read())
        os.kill(pid, 0)
    except (FileNotFoundError, ProcessLookupError):
        return None
    return pid
