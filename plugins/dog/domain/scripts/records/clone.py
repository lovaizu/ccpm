"""The clone of the private repository on this computer, and how its commits reach GitHub, so that
each write is kept at once, one at a time, and every computer comes to hold the same."""

from __future__ import annotations

import fcntl
import os
from collections.abc import Iterator
from contextlib import contextmanager

import git

# Under dog's data folder, apart from what else dog keeps for this computer alone.
_PRIVATE = "private"
# The one branch that every computer writes, which GitHub makes a new repository's default.
_BRANCH = "main"
# So that git sends with the login of gh, which dog's README asks for, whatever helper the
# computer keeps for GitHub.
_HELPER = "credential.https://github.com.helper"


@contextmanager
def held(data: str, repository: str, url: str) -> Iterator[str]:
    """One write at a time on a computer, as dog's conversation and its hooks in each piece's
    session write at once."""
    os.makedirs(data, exist_ok=True)
    with open(os.path.join(data, f"{_PRIVATE}.lock"), "w", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        folder = os.path.join(data, _PRIVATE, *repository.split("/"))
        if not os.path.isdir(folder):
            _clone(url, folder)
        yield folder


def commit(folder: str, message: str) -> None:
    git.must(folder, "add", "--all")
    if git.run(folder, "diff", "--cached", "--quiet").code:
        git.must(folder, "commit", "--quiet", "--message", message)


def head(folder: str) -> str:
    return git.must(folder, "rev-parse", "HEAD").strip()


def back_to(folder: str, commit: str) -> None:
    git.must(folder, "reset", "--quiet", "--hard", commit)


def take_in(folder: str) -> str | None:
    """This computer's commits win over GitHub's where both changed a file, as the later word of
    the user's."""
    fetched = git.run(folder, "fetch", "--quiet", "origin")
    if fetched.code:
        return fetched.said
    upstream = f"origin/{_BRANCH}"
    if git.has(folder, upstream):
        git.must(folder, "rebase", "--quiet", "--strategy-option=theirs", upstream)
    return None


def send(folder: str) -> str | None:
    pushed = git.run(folder, "push", "--quiet", "origin", f"HEAD:{_BRANCH}")
    return pushed.said if pushed.code else None


def _clone(url: str, folder: str) -> None:
    owner = os.path.dirname(folder)
    os.makedirs(owner, exist_ok=True)
    login = ("--config", f"{_HELPER}=", "--config", f"{_HELPER}=!gh auth git-credential")
    git.must(owner, "clone", "--quiet", url, folder, *login)
    # GitHub's repository, as the user made it, is empty, and has no branch yet.
    git.must(folder, "symbolic-ref", "HEAD", f"refs/heads/{_BRANCH}")
