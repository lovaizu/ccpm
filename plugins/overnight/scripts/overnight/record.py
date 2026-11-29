"""Where overnight keeps what outlasts its process, and the form of a work's state and log: the
work's record folder, which the start prints and which holds state.json and the work's one log, as
overnight's README says."""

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
# The statuses of a work that has ended, which overnight runs no more.
_ENDED = ("done", "failed")


@dataclass(frozen=True)
class State:
    """A work's state: its `status`, `waiting`, `running`, `done`, or `failed`; the `dir` it runs
    in; the `session_id` of its conversation, or None before overnight names it as the work's first
    run starts; and how many `runs` it has started, the one going on among them."""

    status: str
    dir: str
    session_id: str | None
    runs: int

    @property
    def ended(self) -> bool:
        """Whether the work is done or failed, so that it runs no more."""
        return self.status in _ENDED


def folder() -> str:
    """Gives the folder where overnight keeps what outlasts its process, its works' record folders
    among them, ~/.local/state/overnight, made where it's missing."""
    states = os.path.expanduser(_STATES)
    os.makedirs(states, exist_ok=True)
    return states


def start(now: datetime, work_dir: str) -> str:
    """Makes the folder of the record of a new work that is added at `now` and runs in `work_dir`,
    named <folder()>/<yyyymmdd-hhmmss>, with its state waiting with no runs, and gives its path. A
    work that is added in the same second as others takes the name with the next number from 2,
    such as <yyyymmdd-hhmmss>-2."""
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
    """The ID of the work whose record folder is `record_dir`, such as 20261128-230012, by which
    the start and the log name the work."""
    return os.path.basename(record_dir)


def read(record_dir: str) -> State:
    """Gives the state that the state.json in the work's `record_dir` holds, as write wrote it."""
    with open(os.path.join(record_dir, _STATE), encoding="utf-8") as f:
        return State(**json.load(f))


def write(record_dir: str, state: State) -> None:
    """Has the state.json in the work's `record_dir` hold `state` alone, as write_whole writes
    it."""
    write_whole(os.path.join(record_dir, _STATE), asdict(state))


def write_whole(path: str, value: object) -> None:
    """Has the file at `path` hold `value` alone, in JSON. A reader at any moment finds the file
    as it was before or as it is after, never half written, as the new file is written beside it
    and then takes its place."""
    with open(path + ".new", "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
        f.write("\n")
    os.replace(path + ".new", path)


def log(record_dir: str, line: str) -> None:
    """Adds `line` and a newline at the end of the log in the work's `record_dir`."""
    with open(os.path.join(record_dir, LOG), "a", encoding="utf-8") as f:
        f.write(line + "\n")
