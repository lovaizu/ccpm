from __future__ import annotations

import json
import os
from dataclasses import asdict, dataclass
from datetime import datetime

_XDG_DEFAULT_STATES = os.path.join("~", ".local", "state", "overnight")
_STATE = "state.json"
_LOG = "log"
_ENDED = ("done", "failed")


@dataclass(frozen=True)
class State:
    status: str
    dir: str
    session_id: str | None
    runs: int

    @property
    def ended(self) -> bool:
        return self.status in _ENDED


def folder() -> str:
    states = os.path.expanduser(_XDG_DEFAULT_STATES)
    os.makedirs(states, exist_ok=True)
    return states


def start(now: datetime, work_dir: str) -> str:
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
    replace_json_atomically(os.path.join(record_dir, _STATE), asdict(state))


def replace_json_atomically(path: str, value: object) -> None:
    with open(path + ".new", "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
        f.write("\n")
    os.replace(path + ".new", path)


def log_path(record_dir: str) -> str:
    return os.path.join(record_dir, _LOG)


def log(record_dir: str, line: str) -> None:
    with open(log_path(record_dir), "a", encoding="utf-8") as f:
        f.write(line + "\n")
