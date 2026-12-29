from __future__ import annotations

import fcntl
import os
from collections.abc import Iterator
from contextlib import contextmanager

import git

_PRIVATE = "private"
_GITHUB_DEFAULT_BRANCH = "main"
_GITHUB_CREDENTIAL_HELPER = "credential.https://github.com.helper"


@contextmanager
def held(data: str, repository: str, url: str) -> Iterator[str]:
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
    fetched = git.run(folder, "fetch", "--quiet", "origin")
    if fetched.code:
        return fetched.said
    upstream = f"origin/{_GITHUB_DEFAULT_BRANCH}"
    if git.has(folder, upstream):
        git.must(folder, "rebase", "--quiet", "--strategy-option=theirs", upstream)
    return None


def send(folder: str) -> str | None:
    pushed = git.run(folder, "push", "--quiet", "origin", f"HEAD:{_GITHUB_DEFAULT_BRANCH}")
    return pushed.said if pushed.code else None


def _clone(url: str, folder: str) -> None:
    owner = os.path.dirname(folder)
    os.makedirs(owner, exist_ok=True)
    login = (
        "--config",
        f"{_GITHUB_CREDENTIAL_HELPER}=",
        "--config",
        f"{_GITHUB_CREDENTIAL_HELPER}=!gh auth git-credential",
    )
    git.must(owner, "clone", "--quiet", url, folder, *login)
    git.must(folder, "symbolic-ref", "HEAD", f"refs/heads/{_GITHUB_DEFAULT_BRANCH}")
