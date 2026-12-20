"""When each piece's session last took a turn that pair's conversation heard of, so that a notice
or a point from before it is known to be one that its session has moved on past."""

from __future__ import annotations

import os
from urllib.parse import quote

_FOLDER = "last-turns"


def record(data: str, repository: str, branch: str, now_ns: int) -> None:
    os.makedirs(os.path.join(data, _FOLDER), exist_ok=True)
    path = _path(data, repository, branch)
    with open(f"{path}.writing", "w", encoding="utf-8") as f:
        f.write(str(now_ns))
    os.replace(f"{path}.writing", path)


def at(data: str, repository: str, branch: str) -> int | None:
    try:
        with open(_path(data, repository, branch), encoding="utf-8") as f:
            return int(f.read())
    except (FileNotFoundError, ValueError):
        return None


def _path(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _FOLDER, quote(f"{repository} {branch}", safe=""))
