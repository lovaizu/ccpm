"""What git holds of a piece or a mend on this computer, from the user's checkout to its branch and
its worktree, so that each starts from all that GitHub holds of it, and stops only once GitHub
holds all that it made."""

from __future__ import annotations

import os
import re

import git
from fault import CantRun, Refused

from sessions.register import Piece

# Where dog makes a worktree itself, in its data folder.
_WORKTREES = "worktrees"
# The owner and name at the end of an address of GitHub's, as https://github.com/<owner>/<name>.git
# or git@github.com:<owner>/<name>.git, as git keeps either for origin.
_REPOSITORY = re.compile(r"[/:]([^/:]+/[^/:]+?)(?:\.git)?/?\Z")
_WHOLE_START = "a piece's session starts from all that the piece pushed"


def check(checkout: str, repository: str) -> None:
    said, named = "no such folder", None
    if os.path.isdir(checkout):
        origin = git.run(checkout, "remote", "get-url", "origin")
        said = origin.said or origin.out.strip()
        named = _REPOSITORY.search(said) if origin.code == 0 else None
    if named is None or named.group(1).lower() != repository.lower():
        raise Refused(
            f"{checkout} isn't a checkout of {repository} from GitHub: {said}. Name the folder"
            f" where the user cloned {repository} on this computer."
        )


def bring_up_branch(checkout: str, branch: str) -> None:
    _fetch(checkout, _WHOLE_START)
    _bring(checkout, branch, "origin/HEAD")


def bring_up_worktree(checkout: str, worktree: str, branch: str) -> None:
    """By a merge that only moves the branch on, as git refuses to fetch into a branch that a
    worktree holds, and the user's work stays as it was where it holds what GitHub lacks."""
    _fetch(checkout, _WHOLE_START)
    # A new piece's branch, in the worktree that session ready made, isn't on GitHub yet.
    if _on_github(checkout, branch):
        git.must(worktree, "merge", "--quiet", "--ff-only", f"origin/{branch}")


def bring_up_mend(checkout: str, repository: str, branch: str, failing: str) -> None:
    """From the mend's own branch on GitHub where an earlier conversation of dog left the mend
    open, so that it goes on with its pull request, and else from the failing branch on GitHub, as
    the one here may hold what its session hasn't pushed."""
    _fetch(checkout, "a mend starts from the failing branch as GitHub holds it")
    if not _on_github(checkout, failing):
        raise Refused(
            f"GitHub holds no branch {failing} of {repository}: name the branch of the pull"
            " request that fails."
        )
    _bring(checkout, branch, f"origin/{failing}")


def worktree_holding(checkout: str, branch: str) -> str | None:
    """One that the user or a tool made before dog, so that the piece goes on in it. The checkout
    itself isn't one, as the end of a piece removes its worktree."""
    entries = git.must(checkout, "worktree", "list", "--porcelain").split("\n\n")
    for worktree in entries[1:]:
        lines = worktree.splitlines()
        if f"branch refs/heads/{branch}" in lines:
            return lines[0].removeprefix("worktree ")
    return None


def own_worktree(data: str, piece: Piece) -> str:
    return os.path.join(data, _WORKTREES, *piece.repository.split("/"), *piece.branch.split("/"))


def add(checkout: str, branch: str, worktree: str) -> None:
    git.must(checkout, "worktree", "add", "--quiet", worktree, branch)


def remove(checkout: str, worktree: str) -> None:
    git.must(checkout, "worktree", "remove", worktree)


def delete(checkout: str, branch: str) -> None:
    if git.has(checkout, f"refs/heads/{branch}"):
        # -D, as a squash merge leaves the branch's commits out of the branch it went into.
        git.must(checkout, "branch", "--quiet", "-D", branch)


def last_pushed(checkout: str, branch: str) -> str | None:
    """The commit that this computer last saw on GitHub's branch, which a push from any worktree
    of the checkout moves."""
    if not _on_github(checkout, branch):
        return None
    return git.must(checkout, "rev-parse", _github_ref(branch)).strip()


def uncommitted(worktree: str) -> bool:
    return bool(git.must(worktree, "status", "--porcelain").strip())


def unpushed(worktree: str) -> str | None:
    if uncommitted(worktree):
        return "changes not committed"
    count = int(git.must(worktree, "rev-list", "--count", "HEAD", "--not", "--remotes=origin"))
    return f"{count} commits not on GitHub" if count else None


def _fetch(checkout: str, why: str) -> None:
    # --prune, so that a branch that GitHub deleted at its merge, as a mend's is, isn't taken for
    # one that it still holds.
    fetched = git.run(checkout, "fetch", "--quiet", "--prune", "origin")
    if fetched.code:
        raise CantRun(f"GitHub can't be reached, and {why}: {fetched.said}")


def _bring(checkout: str, branch: str, start: str) -> None:
    if _on_github(checkout, branch):
        git.must(checkout, "fetch", "--quiet", "origin", f"refs/heads/{branch}:refs/heads/{branch}")
        git.must(checkout, "branch", "--quiet", f"--set-upstream-to=origin/{branch}", branch)
    elif not git.has(checkout, f"refs/heads/{branch}"):
        git.must(checkout, "branch", "--quiet", "--no-track", branch, start)


def _on_github(checkout: str, branch: str) -> bool:
    return git.has(checkout, _github_ref(branch))


def _github_ref(branch: str) -> str:
    return f"refs/remotes/origin/{branch}"
