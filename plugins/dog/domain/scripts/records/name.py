from __future__ import annotations

import os

PRIVATE_REPOSITORY = "repository"
DOGS_SESSION = "session-name"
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
    kept = of(data, _COMPUTER)
    if kept is not None:
        return kept
    host_without_network_domain = hostname.split(".")[0]
    keep(data, _COMPUTER, host_without_network_domain)
    return host_without_network_domain
