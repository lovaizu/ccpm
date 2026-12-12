"""How each notice lies on this computer until pair's conversation takes it, each in a file of
its own, so that notices that sessions keep at once never clash, and pair takes each once, in the
order they came, whether its conversation runs or starts later."""

from __future__ import annotations

import json
import os
import time
from typing import Any

FOLDER = "notices"
# Where a notice is written before it moves among the notices whole, so that take never reads one
# half written.
_WRITING = "notices.writing"


def keep(data: str, notice: dict[str, Any]) -> None:
    name = f"{time.time_ns():020d}-{os.getpid()}.json"
    for folder in (_WRITING, FOLDER):
        os.makedirs(os.path.join(data, folder), exist_ok=True)
    writing = os.path.join(data, _WRITING, name)
    with open(writing, "w", encoding="utf-8") as f:
        f.write(json.dumps(notice) + "\n")
    os.replace(writing, os.path.join(data, FOLDER, name))


def take(data: str) -> list[dict[str, Any]]:
    folder = os.path.join(data, FOLDER)
    if not os.path.isdir(folder):
        return []
    taken = []
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        with open(path, encoding="utf-8") as f:
            taken.append(json.load(f))
        os.remove(path)
    return taken
