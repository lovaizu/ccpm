from __future__ import annotations

import os

from fault import Wrong
from host import Host, checked
from place import WorkPlace

from steering.designing import Steering

_LOCKS = (":(exclude,glob)**/*.lock", ":(exclude,glob)**/*-lock.*")
_MADE_BY_A_PROGRAM = "linguist-generated"
_SET = ("set", "true")


def head(work: WorkPlace, host: Host) -> str:
    what = "the inspector has no commit to read"
    argv = ["git", "rev-parse", "--verify", "HEAD"]
    return checked(host, argv, work.worktree, Wrong, what).out.strip()


def inspected(work: WorkPlace, steering: Steering, host: Host) -> str | None:
    commit = steering.get("inspected")
    if commit is None:
        return None
    held = host(["git", "merge-base", "--is-ancestor", commit, "HEAD"], work.worktree)
    return str(commit) if held.code == 0 else None


def left(work: WorkPlace, steering: Steering, host: Host) -> list[str] | None:
    if "inspected" not in steering:
        return None
    commit = inspected(work, steering, host)
    if commit is None:
        return ["all of it, as the branch no longer holds the commit that the inspector read"]
    return _since(work, commit, host)


def _since(work: WorkPlace, commit: str, host: Host) -> list[str]:
    of_the_branch_itself = ["--first-parent", "--no-merges", "--format=", "--name-only", "-z"]
    record = f":(exclude,top){os.path.relpath(work.folder, work.worktree)}"
    argv = ["git", "log", *of_the_branch_itself, f"{commit}..HEAD", "--", ":/", record, *_LOCKS]
    changed = sorted({each for each in host(argv, work.worktree).out.split("\0") if each})
    if not changed:
        return []
    asked = ["git", "check-attr", "-z", _MADE_BY_A_PROGRAM, "--", *changed]
    said = host(asked, work.worktree).out.split("\0")
    made = {path for path, value in zip(said[::3], said[2::3], strict=False) if value in _SET}
    return [each for each in changed if each not in made]
