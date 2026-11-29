"""What overnight's cases share: the folder of overnight's code on the import path, as its command
puts `scripts/` there, and this folder, where the double of claude lies, as the type checker finds
each there; the system's temporary folder and the home of each case, empty; the double of claude
first on the PATH; a clock that moves only as overnight sleeps; the folders of a case's works; a
work added to the queue as the command adds it; the folder of each run that claude was asked; and
the state and the log that a work's record folder holds."""

from __future__ import annotations

import json
import os
import sys
import tempfile
from collections.abc import Callable, Iterator
from datetime import datetime, timedelta
from typing import Any

import pytest

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
PLUGIN = os.path.join(TOP, "plugins", "overnight")
SCRIPTS = os.path.join(PLUGIN, "scripts")
for folder in (SCRIPTS, HERE):
    if folder not in sys.path:
        sys.path.insert(0, folder)

from claude import claude_double
from overnight import queue, record, work

# The tools that each case's works may use.
TOOLS = "Read,Edit,Bash(pytest:*)"
# The moment that each case's clock starts at, and that each work it adds to the queue is added at.
START = datetime(2026, 11, 28, 23, 0, 12)


@pytest.fixture(autouse=True)
def temp(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> Iterator[str]:
    """The system's temporary folder of the case, empty."""
    folder = os.path.join(str(tmp_path), "system-temp")
    os.makedirs(folder)
    monkeypatch.setattr(tempfile, "tempdir", folder)
    yield folder


@pytest.fixture(autouse=True)
def home(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> str:
    """The home of the case, empty, which `~` names."""
    folder = os.path.join(str(tmp_path), "home")
    os.makedirs(folder)
    monkeypatch.setenv("HOME", folder)
    return folder


@pytest.fixture
def double(tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> claude_double.Double:
    """The double of claude, first on the PATH, which answers nothing until a case gives it
    answers."""
    double = claude_double.Double(os.path.join(str(tmp_path), "claude"))
    monkeypatch.setenv("PATH", double.path + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv(claude_double.FOLDER, double.folder)
    return double


@pytest.fixture
def work_dir(tmp_path: Any) -> str:
    """The folder that the case's work runs in, empty."""
    folder = os.path.join(str(tmp_path), "shop")
    os.makedirs(folder)
    return folder


@pytest.fixture
def api_dir(tmp_path: Any) -> str:
    """The folder that the case's second work runs in, empty."""
    folder = os.path.join(str(tmp_path), "api")
    os.makedirs(folder)
    return folder


class Clock:
    """A clock that stands at 23:00:12 on 28 November 2026 and moves only by what overnight
    sleeps, doing `during_sleep` first on each sleep."""

    def __init__(self) -> None:
        self.time = START
        self.during_sleep: Callable[[], None] = lambda: None

    def now(self) -> datetime:
        return self.time

    def sleep(self, seconds: float) -> None:
        self.during_sleep()
        self.time += timedelta(seconds=seconds)

    def of_work(self) -> work.Clock:
        return work.Clock(self.now, self.sleep)


def folders(top: str, count: int) -> list[str]:
    """`count` empty folders in `top`, one for each work of a case, in the order of their names."""
    made = [os.path.join(top, f"work-{number:02}") for number in range(1, count + 1)]
    for folder in made:
        os.makedirs(folder)
    return made


def add_to_queue(work_dir: str, prompt: str, retries: int, start: datetime | None = None) -> str:
    """Adds a work to the queue as the command does, with the start time `start`, or none, but with
    no runner to run it, and gives the work's record folder."""
    record_dir = record.start(START, work_dir)
    with queue.held() as entries:
        entry = queue.Entry(record_dir, work.Work(work_dir, TOOLS, prompt, retries), start)
        entries.append(entry)
    return record_dir


def state_of(record_dir: str) -> dict[str, Any]:
    """The state that the state.json in the work's `record_dir` holds, as the README names it."""
    with open(os.path.join(record_dir, "state.json"), encoding="utf-8") as f:
        return json.load(f)


def cwds(double: claude_double.Double) -> list[str]:
    """The folder of each run that claude was asked, in order."""
    return [call["cwd"] for call in double.calls()]


def first_line(record_dir: str) -> str:
    """The first line of the log in the work's `record_dir`, which says when its first run
    started."""
    return log_of(record_dir).splitlines()[0]


def log_of(record_dir: str) -> str:
    """What the log in the work's `record_dir` holds, as the README names it."""
    with open(os.path.join(record_dir, "log"), encoding="utf-8") as f:
        return f.read()
