"""The private repository's name that the user gave pair on this computer, kept in pair's data
folder, so that each start there reads it and asks the user only once."""

from __future__ import annotations

import os

_FILE = "repository"


def of(data: str) -> str | None:
    path = os.path.join(data, _FILE)
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as f:
        return f.read().strip()


def keep(data: str, repository: str) -> None:
    os.makedirs(data, exist_ok=True)
    with open(os.path.join(data, _FILE), "w", encoding="utf-8") as f:
        f.write(repository + "\n")
