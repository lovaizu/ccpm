"""The names that dog keeps for this computer alone in its data folder: the private repository's,
which the user gave once here, and that of dog's session, by which each piece's session reaches it,
so that each start here reads them and asks the user only once."""

from __future__ import annotations

import os

REPOSITORY = "repository"
SESSION = "session-name"


def of(data: str, named: str) -> str | None:
    path = os.path.join(data, named)
    if not os.path.isfile(path):
        return None
    with open(path, encoding="utf-8") as f:
        return f.read().strip()


def keep(data: str, named: str, name: str) -> None:
    os.makedirs(data, exist_ok=True)
    with open(os.path.join(data, named), "w", encoding="utf-8") as f:
        f.write(name + "\n")
