from __future__ import annotations

import os
import re
from collections.abc import Sequence
from typing import NamedTuple

import git
from fault import CantRun, Refused

from sessions.register import Piece

_WORKTREES = "worktrees"
_OWNER_AND_NAME_ENDING_A_GITHUB_URL = re.compile(r"[/:]([^/:]+/[^/:]+?)(?:\.git)?/?\Z")
_WHOLE_START = "a piece's session starts from all that the piece pushed"


def check(checkout: str, repository: str) -> None:
    said, named = "no such folder", None
    if os.path.isdir(checkout):
        origin = git.run(checkout, "remote", "get-url", "origin")
        said = origin.said or origin.out.strip()
        named = _OWNER_AND_NAME_ENDING_A_GITHUB_URL.search(said) if origin.code == 0 else None
    if named is None or named.group(1).lower() != repository.lower():
        raise Refused(
            f"{checkout} isn't a checkout of {repository} from GitHub: {said}. Name the folder"
            f" where the user cloned {repository} on this computer."
        )


def fetch(checkout: str, why: str) -> None:
    _reach(checkout, why, "fetch", "--quiet", "--prune", "origin")


def bring_up_branch(checkout: str, branch: str) -> None:
    fetch(checkout, _WHOLE_START)
    _bring(checkout, branch, "origin/HEAD")


def fast_forward_worktree(checkout: str, worktree: str, branch: str) -> None:
    fetch(checkout, _WHOLE_START)
    if _on_github(checkout, branch):
        git.must(worktree, "merge", "--quiet", "--ff-only", f"origin/{branch}")


def bring_up_mend(checkout: str, repository: str, branch: str, failing: str) -> None:
    fetch(checkout, "a mend starts from the failing branch as GitHub holds it")
    if not _on_github(checkout, failing):
        raise Refused(
            f"GitHub holds no branch {failing} of {repository}: name the branch of the pull"
            " request that fails."
        )
    _bring(checkout, branch, f"origin/{failing}")


def linked_worktree_holding(checkout: str, branch: str) -> str | None:
    return next(
        (each.path for each in _worktrees_checkout_first(checkout)[1:] if each.branch == branch),
        None,
    )


def folder_keeping_branch_from_deletion(
    checkout: str, branch: str, worktree: str | None
) -> str | None:
    own = None if worktree is None else os.path.realpath(worktree)
    return next(
        (
            each.path
            for each in _worktrees_checkout_first(checkout)
            if each.branch == branch and os.path.realpath(each.path) != own
        ),
        None,
    )


def add_own_worktree(data: str, piece: Piece) -> str:
    repository, branch = piece.repository.split("/"), piece.branch.split("/")
    worktree = os.path.join(data, _WORKTREES, *repository, *branch)
    git.must(piece.checkout, "worktree", "add", "--quiet", worktree, piece.branch)
    return worktree


def remove(checkout: str, worktree: str, loss_confirmed: bool) -> None:
    if os.path.realpath(worktree) in [
        os.path.realpath(each.path) for each in _worktrees_checkout_first(checkout)
    ]:
        force = ("--force",) if loss_confirmed else ()
        git.must(checkout, "worktree", "remove", *force, worktree)


def delete(checkout: str, branch: str) -> None:
    if git.has(checkout, f"refs/heads/{branch}"):
        git.must(checkout, "branch", "--quiet", "-D", branch)


def delete_on_github(checkout: str, branch: str) -> None:
    if _on_github(checkout, branch):
        push = ("-c", "core.hooksPath=/dev/null", "push", "--quiet", "origin", "--delete")
        deleted = git.run(checkout, *push, f"refs/heads/{branch}")
        if deleted.code:
            raise CantRun(
                f"GitHub didn't delete the branch {branch}, so what the piece left on this computer"
                f" stays: {deleted.said}"
            )


def uncommitted(worktree: str) -> list[str]:
    listed = git.must(worktree, "status", "--porcelain", "-z", "--no-renames")
    return [entry[3:] for entry in listed.split("\0") if entry]


def tips(checkout: str, branch: str, worktree: str | None) -> list[str]:
    refs = [ref for ref in (f"refs/heads/{branch}", _github_ref(branch)) if git.has(checkout, ref)]
    if worktree is None:
        return refs
    return [*refs, git.must(worktree, "rev-parse", "HEAD").strip()]


def pull_heads(checkout: str, numbers: Sequence[int], why: str) -> list[str]:
    if not numbers:
        return []
    refs = [f"refs/pull/{number}/head" for number in numbers]
    listed = _reach(checkout, why, "ls-remote", "--quiet", "origin", *refs)
    _reach(checkout, why, "fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "origin", *refs)
    return [line.split("\t")[0] for line in listed.splitlines()]


def lost(
    checkout: str, tips: Sequence[str], going: Sequence[str], pull_heads: Sequence[str]
) -> list[str]:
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


def _worktrees_checkout_first(checkout: str) -> list[_Worktree]:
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
