"""What git holds of a piece on this computer: the user's checkout that its worktree comes from,
its branch as GitHub holds it, and whether all it made is pushed, so that a session starts from
all that the piece pushed, in a new worktree or the one that a stop kept, and stops only once it
all lies on GitHub."""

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
    _fetch(checkout, "a piece's session starts from all that the piece pushed")
    _bring(checkout, branch, "origin/HEAD")


def prepare_kept(checkout: str, worktree: str, branch: str) -> None:
    """The kept worktree, or one that held the branch before dog, brought up to all that GitHub
    holds of its branch, which another computer may have pushed to since, so that the session goes
    on where the piece stands. git refuses to fetch into a branch that a worktree holds, so the
    worktree takes it by a merge that only moves it on, which leaves the user's work as it was
    where it holds what GitHub lacks. A new piece's branch, in the worktree that session ready
    made, isn't on GitHub yet, and has nothing to take."""
    _fetch(checkout, "a piece's session starts from all that the piece pushed")
    if _has(checkout, f"refs/remotes/origin/{branch}"):
        _must(worktree, "merge", "--quiet", "--ff-only", f"origin/{branch}")


def held(checkout: str, branch: str) -> str | None:
    """The worktree of the checkout that holds the branch, which the user or a tool made before
    dog, so that the piece goes on in it as in a kept one. The checkout itself isn't one, as the
    end of a piece removes its worktree."""
    listed = _must(checkout, "worktree", "list", "--porcelain").split("\n\n")
    for entry in listed[1:]:
        lines = entry.splitlines()
        if f"branch refs/heads/{branch}" in lines:
            return lines[0].removeprefix("worktree ")
    return None


def prepare_mend(checkout: str, repository: str, branch: str, base: str) -> None:
    """The mend's branch as GitHub holds it, where an earlier conversation of dog left the mend
    open, so that the mend goes on with its pull request; else made from the base as GitHub holds
    it, as the base's own branch here may hold what its session hasn't pushed."""
    _fetch(checkout, "a mend starts from the failing branch as GitHub holds it")
    if not _has(checkout, f"refs/remotes/origin/{base}"):
        raise Refused(
            f"GitHub holds no branch {base} of {repository}: name the branch of the pull request"
            " that fails."
        )
    _bring(checkout, branch, f"origin/{base}")


def delete(checkout: str, branch: str) -> None:
    if _has(checkout, f"refs/heads/{branch}"):
        # -D, as a squash merge leaves the branch's commits out of the branch it went into.
        _must(checkout, "branch", "--quiet", "-D", branch)


def add(checkout: str, branch: str, worktree: str) -> None:
    _must(checkout, "worktree", "add", "--quiet", worktree, branch)


def remove(checkout: str, worktree: str) -> None:
    _must(checkout, "worktree", "remove", worktree)


def last_pushed(checkout: str, branch: str) -> str | None:
    """The commit that this computer last saw on GitHub's branch, which a push from any worktree
    of the checkout moves."""
    found = _git(checkout, "rev-parse", "--verify", "--quiet", f"refs/remotes/origin/{branch}")
    return found.out.strip() if found.code == 0 else None


def uncommitted(worktree: str) -> bool:
    return bool(_must(worktree, "status", "--porcelain").strip())


def unpushed(worktree: str) -> str | None:
    if uncommitted(worktree):
        return "changes not committed"
    count = int(_must(worktree, "rev-list", "--count", "HEAD", "--not", "--remotes=origin"))
    return f"{count} commits not on GitHub" if count else None


def _fetch(checkout: str, why: str) -> None:
    # --prune, so that a branch that GitHub deleted at its merge, as a mend's is, isn't taken for
    # one that it still holds.
    fetched = _git(checkout, "fetch", "--quiet", "--prune", "origin")
    if fetched.code:
        raise CantRun(f"GitHub can't be reached, and {why}: {fetched.said}")


def _bring(checkout: str, branch: str, start: str) -> None:
    if _has(checkout, f"refs/remotes/origin/{branch}"):
        _must(checkout, "fetch", "--quiet", "origin", f"refs/heads/{branch}:refs/heads/{branch}")
        _must(checkout, "branch", "--quiet", f"--set-upstream-to=origin/{branch}", branch)
    elif not _has(checkout, f"refs/heads/{branch}"):
        _must(checkout, "branch", "--quiet", "--no-track", branch, start)


def _has(checkout: str, ref: str) -> bool:
    return _git(checkout, "rev-parse", "--verify", "--quiet", ref).code == 0


def _must(folder: str, *args: str) -> str:
    ran = _git(folder, *args)
    if ran.code:
        raise CantRun(f"git {' '.join(args)} in {folder} failed: {ran.said}")
    return ran.out


def _git(folder: str, *args: str) -> Ran:
    return run(["git", *args], cwd=folder)
