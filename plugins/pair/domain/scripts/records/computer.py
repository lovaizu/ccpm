"""The name that this computer goes by in the pieces' records, kept in pair's data folder from its
first use, so that it stays while the network renames the host."""

from __future__ import annotations

import os

_FILE = "computer"


def name_of(data: str, hostname: str) -> str:
    path = os.path.join(data, _FILE)
    if not os.path.isfile(path):
        os.makedirs(data, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            # The host's own name, as a domain that a network adds says nothing of the computer.
            f.write(hostname.split(".")[0] + "\n")
    with open(path, encoding="utf-8") as f:
        return f.read().strip()
