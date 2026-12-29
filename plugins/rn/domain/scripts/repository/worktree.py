from __future__ import annotations

import functools
import os
import re
import tempfile

from fault import Missing, Wrong
from host import Host, checked
from place import WorkPlace

_WORK_FOLDER_NAME = re.compile(r"[0-9]{8}-[a-z0-9]+(?:-[a-z0-9]+){0,4}")


def top(cwd: str, host: Host) -> str:
    shown = host(["git", "rev-parse", "--show-toplevel"], cwd)
    if shown.code != 0:
        raise Missing(f"{cwd} lies in no git worktree; start rn in the worktree of the work")
    return shown.out.strip()


def snapshot(worktree: str, host: Host) -> str:
    with tempfile.TemporaryDirectory(prefix="rn-") as folder:
        env = {"GIT_INDEX_FILE": os.path.join(folder, "index")}

        on_the_throwaway_index = functools.partial(host, env=env)

        def git(*argv: str) -> str:
            what = f"git {argv[0]} can't record {worktree} as it stands"
            ran = checked(on_the_throwaway_index, ["git", *argv], worktree, Wrong, what)
            return ran.out.strip()

        git("read-tree", "HEAD")
        git("add", "-A")
        return git("commit-tree", git("write-tree"), "-p", "HEAD", "-m", "rn: before a refactoring")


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
        if _WORK_FOLDER_NAME.fullmatch(each) and os.path.isdir(os.path.join(folder, each))
    ]
    return [WorkPlace(worktree, each) for each in sorted(found, reverse=True)]
