"""Where the parts of a work put what they make outside the worktree, such as a copy to try or an
environment with its tools. A role that chose its own place left hundreds of megabytes there, and
nothing told whose they were, so rn gives the place and removes it whole."""

from __future__ import annotations

import os
import shutil
import tempfile

from place import WorkPlace

_FOR = "all that you make outside `Worktree` goes in here, and rn removes it"


def given(work: WorkPlace, part: str) -> str:
    folder = os.path.join(_root(work), part)
    os.makedirs(folder, exist_ok=True)
    return f"{folder} ({_FOR})"


def removed(work: WorkPlace) -> None:
    shutil.rmtree(_root(work), ignore_errors=True)


def _root(work: WorkPlace) -> str:
    return os.path.join(tempfile.gettempdir(), f"rn-{work.name}")
