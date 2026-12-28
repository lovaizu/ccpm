"""Where the parts of a work put what they make outside the worktree, such as a copy to try or an
environment with its tools. A role that chose its own place left hundreds of megabytes there, and
nothing told whose they were, so rn gives the place and removes it whole."""

from __future__ import annotations

import os
import shutil

from place import WorkPlace, temporary

_PREFIX = "rn"
_FOR = "all that you make outside `Worktree` goes in here, and rn removes it"


def given(work: WorkPlace, part: str) -> str:
    folder = os.path.join(temporary(work, _PREFIX), part)
    os.makedirs(folder, exist_ok=True)
    return f"{folder} ({_FOR})"


def removed(work: WorkPlace) -> None:
    shutil.rmtree(temporary(work, _PREFIX), ignore_errors=True)
