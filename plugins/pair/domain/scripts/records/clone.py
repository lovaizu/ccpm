"""The clone of the private repository on this computer, and how its commits reach GitHub, so that
each write is kept at once, one at a time, and every computer comes to hold the same."""

from __future__ import annotations

import fcntl
import os
import subprocess
from collections.abc import Iterator
from contextlib import contextmanager
from typing import NamedTuple

from records.fault import CantRun

# Under pair's data folder, apart from what else pair keeps for this computer alone.
PRIVATE = "private"
# The one branch that every computer writes, which GitHub makes a new repository's default.
_BRANCH = "main"
# So that git sends with the login of gh, which pair's README asks for, whatever helper the
# computer keeps for GitHub.
_HELPER = "credential.https://github.com.helper"


class _Ran(NamedTuple):
    code: int
    said: str


def folder_of(data: str, repository: str) -> str:
    return os.path.join(data, PRIVATE, *repository.split("/"))


@contextmanager
def held(data: str, repository: str, url: str) -> Iterator[str]:
    """One write at a time on a computer, as pair's conversation and each piece's session write
    at once."""
    os.makedirs(data, exist_ok=True)
    with open(os.path.join(data, f"{PRIVATE}.lock"), "w", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        folder = folder_of(data, repository)
        if not os.path.isdir(folder):
            _clone(url, folder)
        yield folder


def commit(folder: str, message: str) -> None:
    _must(folder, "add", "--all")
    if _git(folder, "diff", "--cached", "--quiet").code:
        _must(folder, "commit", "--quiet", "--message", message)


def head(folder: str) -> str:
    return _must(folder, "rev-parse", "HEAD")


def back_to(folder: str, commit: str) -> None:
    _must(folder, "reset", "--quiet", "--hard", commit)


def take_in(folder: str) -> str | None:
    """This computer's commits on GitHub's, each winning where both changed a file, as the later
    word of the user's."""
    fetched = _git(folder, "fetch", "--quiet", "origin")
    if fetched.code:
        return fetched.said
    upstream = f"origin/{_BRANCH}"
    if _git(folder, "rev-parse", "--verify", "--quiet", upstream).code == 0:
        rebase = ("rebase", "--quiet", "--strategy-option=theirs", upstream)
        rebased = _git(folder, *rebase)
        while _unmerged(folder):
            _let_this_computer_s_win(folder)
            rebased = _git(folder, "-c", "core.editor=true", "rebase", "--continue")
        _checked(folder, rebase, rebased)
    return None


def send(folder: str) -> str | None:
    pushed = _git(folder, "push", "--quiet", "origin", f"HEAD:{_BRANCH}")
    return pushed.said if pushed.code else None


def _unmerged(folder: str) -> list[str]:
    return _must(folder, "diff", "--name-only", "--diff-filter=U").splitlines()


def _let_this_computer_s_win(folder: str) -> None:
    """Where one computer removed a file that the other changed, which the strategy of theirs
    leaves to the user, as the same later word of the user's."""
    for path in _unmerged(folder):
        # Stage 3 is the side of the commit that the rebase applies, this computer's.
        if _git(folder, "cat-file", "-e", f":3:{path}").code == 0:
            _must(folder, "checkout", "--theirs", "--", path)
            _must(folder, "add", "--", path)
        else:
            _must(folder, "rm", "--quiet", "--", path)


def _clone(url: str, folder: str) -> None:
    os.makedirs(os.path.dirname(folder), exist_ok=True)
    login = ("--config", f"{_HELPER}=", "--config", f"{_HELPER}=!gh auth git-credential")
    _must(os.path.dirname(folder), "clone", "--quiet", url, folder, *login)
    # GitHub's repository, as the user made it, is empty, and has no branch yet.
    _must(folder, "symbolic-ref", "HEAD", f"refs/heads/{_BRANCH}")


def _must(folder: str, *args: str) -> str:
    return _checked(folder, args, _git(folder, *args))


def _checked(folder: str, args: tuple[str, ...], ran: _Ran) -> str:
    if ran.code:
        raise CantRun(f"git {' '.join(args)} in {folder} failed: {ran.said}")
    return ran.said


def _git(folder: str, *args: str) -> _Ran:
    done = subprocess.run(["git", *args], cwd=folder, capture_output=True, text=True, check=False)
    return _Ran(done.returncode, (done.stdout + done.stderr).strip())
