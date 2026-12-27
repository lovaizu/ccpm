from __future__ import annotations

import os
import re

from fault import Missing
from host import Host

_PLUGIN_AT_REPOSITORY = "rn@ccpm"
MARK = f"TODO({_PLUGIN_AT_REPOSITORY}):"
_MARK_NOT_QUOTED_AS_CODE = re.compile(r"(?<!`)\b" + re.escape(MARK))
_HUNK_HEADER = re.compile(r"^@@ -\S+ \+(?P<first_new_line>\d+)")
_ALL_BUT_RNS_RECORDS = [".", ":(exclude).rn"]


def left(worktree: str, host: Host) -> list[str]:
    base = _base(worktree, host)
    diff = host(
        ["git", "diff", "--unified=0", "--no-color", base, "--", *_ALL_BUT_RNS_RECORDS], worktree
    ).out
    found = _added(diff)
    others = host(
        ["git", "ls-files", "--others", "--exclude-standard", "--", *_ALL_BUT_RNS_RECORDS], worktree
    )
    for path in others.out.splitlines():
        with open(os.path.join(worktree, path), encoding="utf-8", errors="replace") as f:
            found += [(path, n, line) for n, line in enumerate(f.read().splitlines(), 1)]
    return [
        f"{path}:{n}: {line}"
        for path, n, line in sorted(found)
        if _MARK_NOT_QUOTED_AS_CODE.search(line)
    ]


def _base(worktree: str, host: Host) -> str:
    named = host(["git", "symbolic-ref", "--quiet", "refs/remotes/origin/HEAD"], worktree)
    if named.code != 0:
        raise Missing(
            "origin names no default branch, so the work's own TODOs can't be told apart;"
            " name it by `git remote set-head origin --auto`"
        )
    return host(["git", "merge-base", "HEAD", named.out.strip()], worktree).out.strip()


def _added(diff: str) -> list[tuple[str, int, str]]:
    found = []
    path, line = "", 0
    for each in diff.splitlines():
        hunk = _HUNK_HEADER.match(each)
        if each.startswith("+++ "):
            path = each[len("+++ b/") :]
        elif hunk:
            line = int(hunk.group("first_new_line"))
        elif each.startswith("+"):
            found.append((path, line, each[1:]))
            line += 1
    return found
