"""Where overnight keeps what outlasts its process, and the form of a work's state and log."""

from __future__ import annotations

import json
import os
from dataclasses import asdict, dataclass
from datetime import datetime

# Where the user's tools keep their state, as the XDG Base Directory Specification's default of
# $XDG_STATE_HOME says, apart from the folder that the work runs in.
_STATES = os.path.join("~", ".local", "state", "overnight")
_STATE = "state.json"
LOG = "log"
_ENDED = ("done", "failed")


@dataclass(frozen=True)
class State:
    """A work's state: `status` is `waiting`, `running`, `done`, or `failed`, `session_id` is None
    until the first run starts, and `runs` counts the one going on."""

    status: str
    dir: str
    session_id: str | None
    runs: int

    @property
    def ended(self) -> bool:
        return self.status in _ENDED


def folder() -> str:
    """Gives the folder that holds what outlasts overnight's process, made where it's missing."""
    states = os.path.expanduser(_STATES)
    os.makedirs(states, exist_ok=True)
    return states


def start(now: datetime, work_dir: str) -> str:
    """Makes the record folder of a new work, with its state waiting, and gives its path, which
    differs from each other work's, even of one added in the same second."""
    states = folder()
    name = now.strftime("%Y%m%d-%H%M%S")
    record_dir = os.path.join(states, name)
    number = 1
    while True:
        try:
            os.mkdir(record_dir)
            break
        except FileExistsError:
            number += 1
            record_dir = os.path.join(states, f"{name}-{number}")
    write(record_dir, State("waiting", work_dir, None, 0))
    return record_dir


def work_id(record_dir: str) -> str:
    return os.path.basename(record_dir)


def read(record_dir: str) -> State:
    with open(os.path.join(record_dir, _STATE), encoding="utf-8") as f:
        return State(**json.load(f))


def write(record_dir: str, state: State) -> None:
    write_whole(os.path.join(record_dir, _STATE), asdict(state))


def write_whole(path: str, value: object) -> None:
    """Has the file at `path` hold `value` alone, in JSON, so that a reader at any moment finds it
    whole, as it was before or as it is after."""
    with open(path + ".new", "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
        f.write("\n")
    os.replace(path + ".new", path)


def log(record_dir: str, line: str) -> None:
    with open(os.path.join(record_dir, LOG), "a", encoding="utf-8") as f:
        f.write(line + "\n")
