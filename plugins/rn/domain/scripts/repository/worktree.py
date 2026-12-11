"""Decides where the work lies in the worktree that rn runs in, and how it's found again: its
folder made at the worktree's top, and each folder of work there found, newest first."""

from __future__ import annotations

import os
import re

from fault import Missing, Wrong
from host import Host
from place import WorkPlace

# The name of a piece of work's folder, as `place.named` gives it.
_NAME = re.compile(r"[0-9]{8}-[a-z0-9]+(?:-[a-z0-9]+){0,4}")


def top(cwd: str, host: Host) -> str:
    """Raises Missing where the folder lies in no git worktree."""
    shown = host(["git", "rev-parse", "--show-toplevel"], cwd)
    if shown.code != 0:
        raise Missing(f"{cwd} lies in no git worktree; start rn in the worktree of the work")
    return shown.out.strip()


def new(work: WorkPlace) -> WorkPlace:
    """Makes the work's folder, empty. Raises Wrong where it already lies there."""
    if os.path.exists(work.folder):
        raise Wrong(f"the work {work.name} already lies at {work.folder}; go on with it")
    os.makedirs(work.folder)
    return work


def works(cwd: str, host: Host) -> list[WorkPlace]:
    """Each piece of work in the worktree that the folder lies in, newest first; none outside a git
    worktree."""
    try:
        worktree = top(cwd, host)
    except Missing:
        return []
    folder = os.path.join(worktree, ".rn")
    names = os.listdir(folder) if os.path.isdir(folder) else []
    found = [
        each
        for each in names
        if _NAME.fullmatch(each) and os.path.isdir(os.path.join(folder, each))
    ]
    return [WorkPlace(worktree, each) for each in sorted(found, reverse=True)]
