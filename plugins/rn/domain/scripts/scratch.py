from __future__ import annotations

import os
import shutil

from place import WorkPlace, temporary

_PREFIX = "rn"
_WHAT_GOES_IN = "all that you make outside `Worktree` goes in here, and rn removes it"


def given(work: WorkPlace, part: str) -> str:
    folder = os.path.join(temporary(work, _PREFIX), part)
    os.makedirs(folder, exist_ok=True)
    return f"{folder} ({_WHAT_GOES_IN})"


def removed(work: WorkPlace) -> None:
    shutil.rmtree(temporary(work, _PREFIX), ignore_errors=True)
