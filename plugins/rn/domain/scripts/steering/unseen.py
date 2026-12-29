from __future__ import annotations

import os

from fault import Wrong
from host import Host, checked
from place import WorkPlace

from steering.designing import Steering

READ_AT = {"inspector": "inspected", "acceptance-tester": "judged"}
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


def waits(work: WorkPlace, steering: Steering, host: Host) -> dict[str, str]:
    lacks = {part: "none has ended" for part, read in READ_AT.items() if read not in steering}
    if "inspector" not in lacks:
        unread = _unread(work, steering, host)
        if unread:
            lacks["inspector"] = f"none has read what changed since: {', '.join(unread)}"
    if "mended" in steering:
        lacks.setdefault(
            "acceptance-tester", "none has tried again what was mended of its findings"
        )
    return {part: lacks[part] for part in READ_AT if part in lacks}


def _unread(work: WorkPlace, steering: Steering, host: Host) -> list[str]:
    commit = inspected(work, steering, host)
    if commit is None:
        return ["all of it, as the branch no longer holds the commit that the inspector read"]
    return _since(work, commit, host)


def _since(work: WorkPlace, commit: str, host: Host) -> list[str]:
    of_the_branch_itself = ["--first-parent", "--format=", "--name-only", "-z"]
    of_a_merge_what_neither_side_held = "--cc"
    record = f":(exclude,top){os.path.relpath(work.folder, work.worktree)}"
    argv = ["git", "log", *of_the_branch_itself, of_a_merge_what_neither_side_held]
    argv += [f"{commit}..HEAD", "--", ":/", record, *_LOCKS]
    changed = sorted({each for each in host(argv, work.worktree).out.split("\0") if each})
    if not changed:
        return []
    asked = ["git", "check-attr", "-z", _MADE_BY_A_PROGRAM, "--", *changed]
    said = host(asked, work.worktree).out.split("\0")
    made = {said[at] for at in range(0, len(said) - 2, 3) if said[at + 2] in _SET}
    return [each for each in changed if each not in made]
