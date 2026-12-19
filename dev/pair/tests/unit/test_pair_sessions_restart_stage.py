"""The cases of sessions/restart.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from sessions import ledger, notice, restart
from sessions.register import Piece, Session

_PIECE = Piece("owner/repo", "feat-x", "/checkout")
_SESSION = Session(_PIECE, "/worktree", "claude", {})


def _stage(data: Path) -> object:
    path = data / "stages" / "owner" / "repo" / "feat-x.json"
    return json.loads(path.read_text())


def _turn(turn: str, **more: object) -> dict[str, object]:
    return {"repository": "owner/repo", "branch": "feat-x", "turn": turn, **more}


def test_restart_runs_a_piece_whose_context_ran_large(tmp_path: Path) -> None:
    r"""Given a piece whose context ran large.
    When restart runs at the nanosecond 3.
    Then the stage file holds { stage: "restarting", since: 3 } before the first word is given.
    """
    seen: list[tuple[str, object]] = []

    def say(_: Session, word: str) -> None:
        seen.append((word, _stage(tmp_path)))
        turn = _turn("end", waits=True) if word == restart.STOP else _turn("clear")
        notice.keep_of_session(str(tmp_path), turn, 3)

    restart.restart(str(tmp_path), _SESSION, say, 3)
    assert seen[0] == (restart.STOP, {"stage": "restarting", "since": 3})
    assert [word for word, _ in seen] == [restart.STOP, restart.CLEAR, restart.START]


def test_restart_runs_a_restart_stopped_by_a_trouble(tmp_path: Path) -> None:
    r"""Given a restart stopped by a trouble.
    When restart runs.
    Then the stage file holds stopped and the notice of the trouble is kept, as before.
    """

    def say(_: Session, __: str) -> None:
        notice.keep_of_session(str(tmp_path), _turn("start", trouble="taken by laptop"), 3)

    with pytest.raises(restart.Told, match="taken by laptop"):
        restart.restart(str(tmp_path), _SESSION, say, 4)
    assert _stage(tmp_path) == {"stage": "stopped", "since": 4}
    assert [each["trouble"] for each in ledger.open_ones(str(tmp_path))] == ["taken by laptop"]
