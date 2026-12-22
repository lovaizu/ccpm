"""The names that dog keeps for this computer alone in its data folder, so that each start here
reads them and asks the user only once."""

from __future__ import annotations

import os

# The private repository's, which the user gave once here.
REPOSITORY = "repository"
# That of dog's session, by which each piece's session reaches it.
SESSION = "session-name"
_COMPUTER = "computer"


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


def of_computer(data: str, hostname: str) -> str:
    """The name that this computer goes by in the pieces' records, kept from its first use, so
    that it stays while the network renames the host."""
    kept = of(data, _COMPUTER)
    if kept is not None:
        return kept
    # The host's own name, as a domain that a network adds says nothing of the computer.
    name = hostname.split(".")[0]
    keep(data, _COMPUTER, name)
    return name
