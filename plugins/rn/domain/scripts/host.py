"""How rn's code reaches git and gh, the only programs outside rn that it runs, so that a test can
put a double of them in their place."""

from __future__ import annotations

import os
import subprocess
from collections.abc import Mapping, Sequence
from typing import NamedTuple, Protocol

from fault import CantRun, Wrong


class Ran(NamedTuple):
    code: int
    out: str
    err: str


class Host(Protocol):
    def __call__(
        self, argv: Sequence[str], cwd: str, env: Mapping[str, str] | None = None
    ) -> Ran: ...


def run(argv: Sequence[str], cwd: str, env: Mapping[str, str] | None = None) -> Ran:
    if argv[0] not in ("git", "gh"):
        raise Wrong(f"rn runs only git and gh, not {argv[0]!r}")
    try:
        done = subprocess.run(
            list(argv),
            cwd=cwd,
            env={**os.environ, **env} if env else None,
            capture_output=True,
            text=True,
            check=False,
        )
    except OSError as error:
        raise CantRun(f"{argv[0]} can't start: {error}") from None
    return Ran(done.returncode, done.stdout, done.stderr)


def checked(host: Host, argv: Sequence[str], cwd: str, fault: type[Exception], what: str) -> Ran:
    ran = host(argv, cwd)
    if ran.code != 0:
        raise fault(f"{what}: {(ran.out + ran.err).strip()}")
    return ran
