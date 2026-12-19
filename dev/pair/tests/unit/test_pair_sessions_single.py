"""The cases of sessions/single.py, each with its Given, When, and Then."""

from __future__ import annotations

import os
from pathlib import Path

import pytest
from records.fault import Refused
from sessions import single


def _pid(data: Path, kind: str) -> str:
    return (data / "locks" / f"{kind}.pid").read_text()


def _other_process() -> int:
    """A process that runs, other than this one: the one that started this."""
    return os.getppid()


def _gone_process() -> int:
    """A process id that no process holds."""
    pid = 4_000_000
    while True:
        try:
            os.kill(pid, 0)
        except ProcessLookupError:
            return pid
        pid += 1


def test_held_enters_no_holder_of_the_kind_wait(tmp_path: Path) -> None:
    r"""Given no holder of the kind "wait".
    When held enters.
    Then it enters, and locks/wait.pid holds this process's id while it holds.
    """
    with single.held(str(tmp_path), "wait"):
        assert _pid(tmp_path, "wait") == str(os.getpid())


def test_held_enters_a_holder_of_wait_that_runs(tmp_path: Path) -> None:
    r"""Given a holder of "wait" that runs.
    When held enters for "wait".
    Then it refuses naming the holder's process, does not enter, and leaves locks/wait.pid as it
        was.
    """
    (tmp_path / "locks").mkdir()
    (tmp_path / "locks" / "wait.pid").write_text(str(_other_process()))
    holder = str(_other_process())
    with pytest.raises(Refused, match=holder), single.held(str(tmp_path), "wait"):
        pytest.fail("a second wait entered")
    assert _pid(tmp_path, "wait") == str(_other_process())


def test_held_enters_a_holder_of_wait_that_runs_2(tmp_path: Path) -> None:
    r"""Given a holder of "wait" that runs.
    When held enters for "watch".
    Then it enters, and both files hold their own process's id.
    """
    (tmp_path / "locks").mkdir()
    (tmp_path / "locks" / "wait.pid").write_text(str(_other_process()))
    with single.held(str(tmp_path), "watch"):
        assert _pid(tmp_path, "watch") == str(os.getpid())
        assert _pid(tmp_path, "wait") == str(_other_process())


def test_held_enters_a_lockswaitpid_whose_process_no_longer_runs(tmp_path: Path) -> None:
    r"""Given a locks/wait.pid whose process no longer runs.
    When held enters for "wait".
    Then it enters and the file holds this process's id.
    """
    (tmp_path / "locks").mkdir()
    (tmp_path / "locks" / "wait.pid").write_text(str(_gone_process()))
    with single.held(str(tmp_path), "wait"):
        assert _pid(tmp_path, "wait") == str(os.getpid())


def test_held_enters_a_hold_that_ended_by_leaving_its(tmp_path: Path) -> None:
    r"""Given a hold that ended by leaving its context, once by the end and once by an exception.
    When held enters again.
    Then the file is gone after each and the next one enters.
    """
    with single.held(str(tmp_path), "wait"):
        pass
    assert not (tmp_path / "locks" / "wait.pid").exists()
    with pytest.raises(RuntimeError), single.held(str(tmp_path), "wait"):
        raise RuntimeError("the wait failed")
    assert not (tmp_path / "locks" / "wait.pid").exists()
    with single.held(str(tmp_path), "wait"):
        assert _pid(tmp_path, "wait") == str(os.getpid())
