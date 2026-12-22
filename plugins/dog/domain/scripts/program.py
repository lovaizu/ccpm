"""How dog's scripts run the programs outside dog, git, gh, herdr, and claude, so that what each
says reaches whoever ran the script in that program's own words."""

from __future__ import annotations

import subprocess
from collections.abc import Sequence
from typing import NamedTuple


class Ran(NamedTuple):
    code: int
    out: str
    said: str


def run(argv: Sequence[str], cwd: str | None = None) -> Ran:
    done = subprocess.run(list(argv), cwd=cwd, capture_output=True, text=True, check=False)
    return Ran(done.returncode, done.stdout, done.stderr.strip())
