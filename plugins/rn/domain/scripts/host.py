"""Decides how rn's code reaches git and gh, the only programs outside rn that it runs, so
that a test puts a double of them in their place."""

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
    """How rn's code runs git or gh: `run`, or a test's double."""

    def __call__(
        self, argv: Sequence[str], cwd: str, env: Mapping[str, str] | None = None
    ) -> Ran: ...


def run(argv: Sequence[str], cwd: str, env: Mapping[str, str] | None = None) -> Ran:
    """Runs git or gh, with `env` added to the environment of rn's own process. Gives what it gave
    whatever its exit code, as the caller judges the result. Raises Wrong for any other program, and
    CantRun where it can't start."""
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
    """Runs the command through the host, raising `fault` as `<what>: <what it printed>` where it
    gives other than 0."""
    ran = host(argv, cwd)
    if ran.code != 0:
        raise fault(f"{what}: {(ran.out + ran.err).strip()}")
    return ran
