from __future__ import annotations

import contextlib
import os
import shutil

from fault import CantRun, Wrong
from host import Host, checked
from place import WorkPlace, temporary

_KEPT_FOR_LATER_WORK = "best-practices"


def folder(work: WorkPlace, round_: str) -> str:
    within = os.path.relpath(os.path.normpath(round_), work.tasks)
    if within == os.curdir or within.startswith(os.pardir):
        raise Wrong(f"{round_}: isn't a Round's folder within {work.tasks}")
    within = within.replace(os.sep, "-")
    return os.path.join(_trials(work), within) + os.sep


def starting_state(work: WorkPlace, round_: str, host: Host) -> str:
    made = folder(work, round_)
    if os.path.exists(made):
        shutil.rmtree(made)
    clone = ["git", "clone", "-q", work.worktree, made]
    checked(host, clone, work.worktree, CantRun, f"git can't clone the work's worktree into {made}")
    _changes_copied(work, made, host)
    _records_of_works_removed(made)
    return made


def _changes_copied(work: WorkPlace, made: str, host: Host) -> None:
    what = "git can't list the worktree's changes"
    with_each_rename_as_a_removal = ["git", "diff", "-z", "--name-only", "--no-renames", "HEAD"]
    others = ["git", "ls-files", "-z", "--others", "--exclude-standard"]
    changed = checked(host, with_each_rename_as_a_removal, work.worktree, CantRun, what).out.split(
        "\0"
    )
    changed += checked(host, others, work.worktree, CantRun, what).out.split("\0")
    for each in filter(None, changed):
        target = os.path.join(made, each)
        if not os.path.lexists(os.path.join(work.worktree, each)):
            with contextlib.suppress(FileNotFoundError):
                os.remove(target)
        else:
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copy2(os.path.join(work.worktree, each), target)


def _records_of_works_removed(made: str) -> None:
    rn = os.path.join(made, ".rn")
    if not os.path.isdir(os.path.join(rn, _KEPT_FOR_LATER_WORK)):
        shutil.rmtree(rn, ignore_errors=True)
        return
    for each in os.listdir(rn):
        if each == _KEPT_FOR_LATER_WORK:
            continue
        path = os.path.join(rn, each)
        if os.path.isdir(path):
            shutil.rmtree(path)
        else:
            os.remove(path)


def removed(work: WorkPlace, round_: str) -> None:
    shutil.rmtree(folder(work, round_), ignore_errors=True)
    with contextlib.suppress(OSError):
        os.rmdir(_trials(work))


def _trials(work: WorkPlace) -> str:
    return temporary(work, "rn-trial")
