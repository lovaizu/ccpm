"""What git holds of a piece on this computer: the user's checkout that its worktree comes from,
its branch as GitHub holds it, and whether all it made is pushed, so that a session starts from
all that the piece pushed and stops only once it all lies on GitHub."""

from __future__ import annotations

import os
import re

from records.fault import CantRun, Refused

from sessions.program import Ran, run

# The owner and name at the end of an address of GitHub's, as https://github.com/<owner>/<name>.git
# or git@github.com:<owner>/<name>.git, as git keeps either for origin.
_REPOSITORY = re.compile(r"[/:]([^/:]+/[^/:]+?)(?:\.git)?/?\Z")


def check(checkout: str, repository: str) -> None:
    said, named = "no such folder", None
    if os.path.isdir(checkout):
        origin = _git(checkout, "remote", "get-url", "origin")
        said = origin.said or origin.out.strip()
        named = _REPOSITORY.search(said) if origin.code == 0 else None
    if named is None or named.group(1).lower() != repository.lower():
        raise Refused(
            f"{checkout} isn't a checkout of {repository} from GitHub: {said}. Name the folder"
            f" where the user cloned {repository} on this computer."
        )


def prepare(checkout: str, branch: str) -> None:
    """The branch brought up to all that GitHub holds of it, or made from the default branch for a
    new piece, so that the worktree starts where the piece stands."""
    fetched = _git(checkout, "fetch", "--quiet", "origin")
    if fetched.code:
        raise CantRun(
            "GitHub can't be reached, and a piece's session starts from all that the piece pushed:"
            f" {fetched.said}"
        )
    if _has(checkout, f"refs/remotes/origin/{branch}"):
        _must(checkout, "fetch", "--quiet", "origin", f"refs/heads/{branch}:refs/heads/{branch}")
        _must(checkout, "branch", "--quiet", f"--set-upstream-to=origin/{branch}", branch)
    elif not _has(checkout, f"refs/heads/{branch}"):
        _must(checkout, "branch", "--quiet", "--no-track", branch, "origin/HEAD")


def add(checkout: str, branch: str, worktree: str) -> None:
    _must(checkout, "worktree", "add", "--quiet", worktree, branch)


def remove(checkout: str, worktree: str) -> None:
    _must(checkout, "worktree", "remove", worktree)


def unpushed(worktree: str) -> str | None:
    if _must(worktree, "status", "--porcelain").strip():
        return "changes not committed"
    count = int(_must(worktree, "rev-list", "--count", "HEAD", "--not", "--remotes=origin"))
    return f"{count} commits not on GitHub" if count else None


def _has(checkout: str, ref: str) -> bool:
    return _git(checkout, "rev-parse", "--verify", "--quiet", ref).code == 0


def _must(folder: str, *args: str) -> str:
    ran = _git(folder, *args)
    if ran.code:
        raise CantRun(f"git {' '.join(args)} in {folder} failed: {ran.said}")
    return ran.out


def _git(folder: str, *args: str) -> Ran:
    return run(["git", *args], cwd=folder)
