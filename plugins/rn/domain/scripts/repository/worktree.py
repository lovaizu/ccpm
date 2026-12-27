from __future__ import annotations

import os

from fault import Missing, Wrong
from host import Host
from place import WORK_NAME, WorkPlace


def top(cwd: str, host: Host) -> str:
    shown = host(["git", "rev-parse", "--show-toplevel"], cwd)
    if shown.code != 0:
        raise Missing(f"{cwd} lies in no git worktree; start rn in the worktree of the work")
    return shown.out.strip()


def new(work: WorkPlace) -> WorkPlace:
    if os.path.exists(work.folder):
        raise Wrong(f"the work {work.name} already lies at {work.folder}; go on with it")
    os.makedirs(work.folder)
    return work


def works(cwd: str, host: Host) -> list[WorkPlace]:
    try:
        worktree = top(cwd, host)
    except Missing:
        return []
    folder = os.path.join(worktree, ".rn")
    names = os.listdir(folder) if os.path.isdir(folder) else []
    found = [
        each
        for each in names
        if WORK_NAME.fullmatch(each) and os.path.isdir(os.path.join(folder, each))
    ]
    return [WorkPlace(worktree, each) for each in sorted(found, reverse=True)]
