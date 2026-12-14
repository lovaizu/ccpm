"""How each notice lies on this computer until pair's conversation takes it, or the restart of the
session that it tells of, each in a file of its own, so that notices that sessions keep at once
never clash, each is taken once, in the order they came, whether pair's conversation runs or
starts later, a restart alone hears of its session's turns while it runs, and pair's conversation
hears only of the turns that it acts on, as each notice that it takes wakes it."""

from __future__ import annotations

import contextlib
import json
import os
import shutil
import time
from collections.abc import Iterator
from functools import partial
from typing import Any, Callable

FOLDER = "notices"
# Where a notice is written before it moves among the notices whole, so that take never reads one
# half written.
_WRITING = "notices.writing"
_RESTARTS = "restarts"
# The process of the restart, so that a restart cut short, as when pair's conversation closes, holds
# back no notice of its session.
_PID = "pid"

Taken = list[dict[str, Any]]


def keep(data: str, notice: dict[str, Any]) -> None:
    _put(data, os.path.join(data, FOLDER), notice)


def keep_of_session(data: str, notice: dict[str, Any]) -> None:
    repository, branch = notice["repository"], notice["branch"]
    if restarting(data, repository, branch):
        _put(data, os.path.join(_restart(data, repository, branch), FOLDER), notice)
    elif _acted_on(notice):
        _put(data, os.path.join(data, FOLDER), notice)


def take(data: str) -> Taken:
    return _take(os.path.join(data, FOLDER))


@contextlib.contextmanager
def held_for_restart(data: str, repository: str, branch: str) -> Iterator[Callable[[], Taken]]:
    restart = _restart(data, repository, branch)
    os.makedirs(restart, exist_ok=True)
    with open(os.path.join(restart, _PID), "w", encoding="utf-8") as f:
        f.write(str(os.getpid()))
    try:
        yield partial(_take, os.path.join(restart, FOLDER))
    finally:
        shutil.rmtree(restart)


def restarting(data: str, repository: str, branch: str) -> bool:
    try:
        with open(os.path.join(_restart(data, repository, branch), _PID), encoding="utf-8") as f:
            os.kill(int(f.read()), 0)
    except (FileNotFoundError, ProcessLookupError):
        return False
    return True


def waits(notice: dict[str, Any]) -> bool:
    return notice["turn"] == "end" and notice["waits"]


def _acted_on(notice: dict[str, Any]) -> bool:
    return "trouble" in notice or waits(notice)


def _restart(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _RESTARTS, *repository.split("/"), *branch.split("/"))


def _put(data: str, folder: str, notice: dict[str, Any]) -> None:
    name = f"{time.time_ns():020d}-{os.getpid()}.json"
    os.makedirs(os.path.join(data, _WRITING), exist_ok=True)
    os.makedirs(folder, exist_ok=True)
    writing = os.path.join(data, _WRITING, name)
    with open(writing, "w", encoding="utf-8") as f:
        f.write(json.dumps(notice) + "\n")
    os.replace(writing, os.path.join(folder, name))


def _take(folder: str) -> Taken:
    if not os.path.isdir(folder):
        return []
    taken = []
    for name in sorted(os.listdir(folder)):
        path = os.path.join(folder, name)
        with open(path, encoding="utf-8") as f:
            taken.append(json.load(f))
        os.remove(path)
    return taken
