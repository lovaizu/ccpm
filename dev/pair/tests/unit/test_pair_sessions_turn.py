"""The cases of sessions/turn.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from records.command import Outside
from sessions import glance, notice, turn
from sessions.register import Piece, Session

_PIECE = Piece("owner/repo", "feat-x", "/checkout")


def _session(tmp_path: Path) -> Session:
    return Session(_PIECE, str(tmp_path / "worktree"), "claude", {})


def _outside(tmp_path: Path) -> Outside:
    return Outside({"CLAUDE_PLUGIN_DATA": str(tmp_path)}, "desktop", "")


def _records(monkeypatch: pytest.MonkeyPatch, code: int, said: str = "") -> None:
    """The records script answering `code` to each of the piece's verbs."""
    monkeypatch.setattr(turn.records, "main", lambda *_: (code, "", said))
    monkeypatch.setattr(turn.checkout, "unpushed", lambda _: None)


def _hook(tmp_path: Path, **more: Any) -> dict[str, Any]:
    transcript = tmp_path / "transcript.jsonl"
    usage = {"input_tokens": 1, "cache_creation_input_tokens": 2, "cache_read_input_tokens": 3}
    reply = {"role": "assistant", "content": [{"type": "text", "text": "done"}]}
    entry = {"type": "assistant", "message": {**reply, "usage": {**usage, "output_tokens": 4}}}
    transcript.write_text(json.dumps(entry) + "\n")
    return {"transcript_path": str(transcript), "last_assistant_message": "done", **more}


def _stage(tmp_path: Path) -> object:
    path = tmp_path / "stages" / "owner" / "repo" / "feat-x.json"
    return json.loads(path.read_text()) if path.is_file() else None


def test_started_runs_a_piece_whose_stage_file_holds_settling(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a piece whose stage file holds settling and whose records run succeeds.
    When started runs at the nanosecond 7 as the piece's next turn starts.
    Then the stage file holds { stage: "working", since: 7 }.
    """
    _records(monkeypatch, 0)
    glance.stage_to(str(tmp_path), "owner/repo", "feat-x", "settling", 1)
    answer = turn.started(str(tmp_path), _session(tmp_path), {}, _outside(tmp_path), 7)
    assert answer == (0, "", "")
    assert _stage(tmp_path) == {"stage": "working", "since": 7}


def test_started_runs_a_piece_whose_session_starts_a_turn(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a piece whose session starts a turn and whose records run fails.
    When started runs.
    Then the stage file holds stopped, and the hook's answer is the block with the reason, as
        before.
    """
    _records(monkeypatch, 1, "records: taken by laptop.")
    code, printed, _ = turn.started(str(tmp_path), _session(tmp_path), {}, _outside(tmp_path), 7)
    assert (code, json.loads(printed)) == (
        0,
        {"decision": "block", "reason": "records: taken by laptop."},
    )
    assert _stage(tmp_path) == {"stage": "stopped", "since": 7}


def test_ended_runs_a_turns_end_that_waits_with_the(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a turn's end that waits, with the piece's work pushed.
    When ended runs at the nanosecond 9.
    Then the stage file holds { stage: "settling", since: 9 }.
    """
    _records(monkeypatch, 0)
    answer = turn.ended(str(tmp_path), _session(tmp_path), _hook(tmp_path), _outside(tmp_path), 9)
    assert answer == (0, "", "")
    assert _stage(tmp_path) == {"stage": "settling", "since": 9}


def test_ended_runs_a_turns_end_with_a_background_task(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a turn's end with a background task still running, so that it does not wait.
    When ended runs.
    Then the stage file is as it was.
    """
    _records(monkeypatch, 0)
    glance.stage_to(str(tmp_path), "owner/repo", "feat-x", "working", 1)
    hook = _hook(tmp_path, background_tasks=[{"id": "a1"}])
    turn.ended(str(tmp_path), _session(tmp_path), hook, _outside(tmp_path), 9)
    assert _stage(tmp_path) == {"stage": "working", "since": 1}


def test_ended_runs_a_turns_end_that_waits_whose_records(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a turn's end that waits, whose records wait fails.
    When ended runs.
    Then the stage file holds stopped.
    """
    _records(monkeypatch, 1, "records: taken by laptop.")
    turn.ended(str(tmp_path), _session(tmp_path), _hook(tmp_path), _outside(tmp_path), 9)
    assert _stage(tmp_path) == {"stage": "stopped", "since": 9}


def test_cleared_runs_a_piece_in_the_stage_settling(tmp_path: Path) -> None:
    r"""Given a piece in the stage settling.
    When cleared runs.
    Then the stage file is as it was.
    """
    glance.stage_to(str(tmp_path), "owner/repo", "feat-x", "settling", 1)
    turn.cleared(str(tmp_path), _session(tmp_path), {}, _outside(tmp_path), 9)
    assert _stage(tmp_path) == {"stage": "settling", "since": 1}


def test_started_runs_a_piece_whose_restart_runs(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a piece in the stage restarting, whose restart runs.
    When started runs for the turn that the restart gives its session.
    Then the stage file is as it was, as the stages of a restart are the restart's.
    """
    _records(monkeypatch, 0)
    data = str(tmp_path)
    glance.stage_to(data, "owner/repo", "feat-x", "restarting", 1)
    with notice.held_for_restart(data, "owner/repo", "feat-x"):
        turn.started(data, _session(tmp_path), {}, _outside(tmp_path), 7)
    assert _stage(tmp_path) == {"stage": "restarting", "since": 1}
