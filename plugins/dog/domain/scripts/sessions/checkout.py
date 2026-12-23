"""What git holds of a piece or a mend on this computer, from the user's checkout to its branch and
its worktree, and what GitHub holds of the same, so that each starts from all that GitHub holds of
it, stops only once GitHub holds all that it made, and ends with each work that would be lost
named."""

from __future__ import annotations

import os
import re
from collections.abc import Sequence
from typing import NamedTuple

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


def fetch(checkout: str, why: str) -> None:
    # --prune, so that a branch that GitHub deleted at its merge, as a mend's is, isn't taken for
    # one that it still holds.
    _reach(checkout, why, "fetch", "--quiet", "--prune", "origin")


def bring_up_branch(checkout: str, branch: str) -> None:
    fetch(checkout, _WHOLE_START)
    _bring(checkout, branch, "origin/HEAD")


def bring_up_worktree(checkout: str, worktree: str, branch: str) -> None:
    """By a merge that only moves the branch on, as git refuses to fetch into a branch that a
    worktree holds, and the user's work stays as it was where it holds what GitHub lacks."""
    fetch(checkout, _WHOLE_START)
    # A new piece's branch, in the worktree that session ready made, isn't on GitHub yet.
    if _on_github(checkout, branch):
        git.must(worktree, "merge", "--quiet", "--ff-only", f"origin/{branch}")


def bring_up_mend(checkout: str, repository: str, branch: str, failing: str) -> None:
    """From the mend's own branch on GitHub where an earlier conversation of dog left the mend
    open, so that it goes on with its pull request, and else from the failing branch on GitHub, as
    the one here may hold what its session hasn't pushed."""
    fetch(checkout, "a mend starts from the failing branch as GitHub holds it")
    if not _on_github(checkout, failing):
        raise Refused(
            f"GitHub holds no branch {failing} of {repository}: name the branch of the pull"
            " request that fails."
        )
    _bring(checkout, branch, f"origin/{failing}")


def worktree_holding(checkout: str, branch: str) -> str | None:
    """One that the user or a tool made before dog, so that the piece goes on in it. The checkout
    itself isn't one, as the end of a piece removes its worktree."""
    return next((each.path for each in _worktrees(checkout)[1:] if each.branch == branch), None)


def held_outside(checkout: str, branch: str, worktree: str | None) -> str | None:
    """The folder that keeps git from deleting the branch once its worktree is gone."""
    own = None if worktree is None else os.path.realpath(worktree)
    return next(
        (
            each.path
            for each in _worktrees(checkout)
            if each.branch == branch and os.path.realpath(each.path) != own
        ),
        None,
    )


def own_worktree(data: str, piece: Piece) -> str:
    return os.path.join(data, _WORKTREES, *piece.repository.split("/"), *piece.branch.split("/"))


def add(checkout: str, branch: str, worktree: str) -> None:
    git.must(checkout, "worktree", "add", "--quiet", worktree, branch)


def remove(checkout: str, worktree: str, loss_confirmed: bool) -> None:
    # The user may have removed it by hand.
    if os.path.realpath(worktree) in [os.path.realpath(each.path) for each in _worktrees(checkout)]:
        force = ("--force",) if loss_confirmed else ()
        git.must(checkout, "worktree", "remove", *force, worktree)


def delete(checkout: str, branch: str) -> None:
    if git.has(checkout, f"refs/heads/{branch}"):
        # -D, as a squash merge leaves the branch's commits out of the branch it went into.
        git.must(checkout, "branch", "--quiet", "-D", branch)


def delete_on_github(checkout: str, branch: str) -> None:
    if _on_github(checkout, branch):
        # Without the checkout's hooks, as a deletion sends no content for them to check, and one
        # that fails on what the user's checkout holds would stop the end of a piece it isn't about.
        push = ("-c", "core.hooksPath=/dev/null", "push", "--quiet", "origin", "--delete")
        deleted = git.run(checkout, *push, f"refs/heads/{branch}")
        if deleted.code:
            raise CantRun(
                f"GitHub didn't delete the branch {branch}, so what the piece left on this computer"
                f" stays: {deleted.said}"
            )


def uncommitted(worktree: str) -> list[str]:
    # -z, as git escapes a name in Japanese without it, and --no-renames, as -z gives a rename's
    # old name as an entry of another form.
    listed = git.must(worktree, "status", "--porcelain", "-z", "--no-renames")
    return [entry[3:] for entry in listed.split("\0") if entry]


def tips(checkout: str, branch: str, worktree: str | None) -> list[str]:
    """The worktree's own among them, as it may hold commits on no branch."""
    refs = [ref for ref in (f"refs/heads/{branch}", _github_ref(branch)) if git.has(checkout, ref)]
    if worktree is None:
        return refs
    return [*refs, git.must(worktree, "rev-parse", "HEAD").strip()]


def pull_heads(checkout: str, numbers: Sequence[int], why: str) -> list[str]:
    """Fetched too, as this computer lacks the commits of a piece that went on on another."""
    if not numbers:
        return []
    refs = [f"refs/pull/{number}/head" for number in numbers]
    listed = _reach(checkout, why, "ls-remote", "--quiet", "origin", *refs)
    # FETCH_HEAD stays the user's, as they may be at a fetch of their own in the checkout.
    _reach(checkout, why, "fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", *refs)
    return [line.split("\t")[0] for line in listed.splitlines()]


def lost(
    checkout: str, tips: Sequence[str], going: Sequence[str], pull_heads: Sequence[str]
) -> list[str]:
    """The commits that neither a pull request nor a branch that stays on GitHub holds."""
    if not tips:
        return []
    leaving = [f"--exclude=origin/{branch}" for branch in going]
    held = ("--not", *pull_heads, *leaving, "--remotes=origin")
    return git.must(checkout, "rev-list", "--oneline", *tips, *held).splitlines()


def unpushed(worktree: str) -> str | None:
    if uncommitted(worktree):
        return "changes not committed"
    count = int(git.must(worktree, "rev-list", "--count", "HEAD", "--not", "--remotes=origin"))
    return f"{count} commits not on GitHub" if count else None


class _Worktree(NamedTuple):
    path: str
    branch: str | None


def _worktrees(checkout: str) -> list[_Worktree]:
    """The checkout itself first."""
    entries = git.must(checkout, "worktree", "list", "--porcelain").strip().split("\n\n")
    return [_worktree(entry.splitlines()) for entry in entries]


def _worktree(lines: list[str]) -> _Worktree:
    on = "branch refs/heads/"
    branch = next((line.removeprefix(on) for line in lines if line.startswith(on)), None)
    return _Worktree(lines[0].removeprefix("worktree "), branch)


def _reach(checkout: str, why: str, *args: str) -> str:
    ran = git.run(checkout, *args)
    if ran.code:
        raise CantRun(f"GitHub can't be reached, and {why}: {ran.said}")
    return ran.out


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
