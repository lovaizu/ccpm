"""The cases of sessions/waiting.py, each with its Given, When, and Then."""

from __future__ import annotations

import io
import json
import os
import stat
from pathlib import Path

import pytest
from points import store
from points.command import main as points_main
from records import clone, name
from records.command import Outside
from sessions import ledger, notice, waiting

_PIECE: store.PieceRef = {"repository": "owner/repo", "branch": "feat-x"}
_TURN_END = {"repository": "owner/repo", "branch": "feat-x", "turn": "end", "waits": True}
_NOW = 10**12


def _records(data: Path, *branches: str) -> None:
    """The private repository's clone, holding a piece's record for each branch."""
    name.keep(str(data), "me/private")
    work = Path(clone.folder_of(str(data), "me/private")) / "work" / "owner" / "repo"
    work.mkdir(parents=True, exist_ok=True)
    for branch in branches:
        record = {"computer": "desktop", "waiting": True, "pushed": True}
        (work / f"{branch}.json").write_text(json.dumps(record))


def _gh(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, answer: str, code: int = 0) -> None:
    bin_folder = tmp_path / "bin"
    bin_folder.mkdir(exist_ok=True)
    script = bin_folder / "gh"
    script.write_text(f"#!/bin/sh\ncat <<'EOF'\n{answer}\nEOF\nexit {code}\n")
    script.chmod(script.stat().st_mode | stat.S_IEXEC)
    monkeypatch.setenv("PATH", f"{bin_folder}{os.pathsep}{os.environ['PATH']}")


def _pulls(*states: str) -> str:
    return json.dumps([{"state": each} for each in states])


def _kept_ids(data: Path) -> list[str]:
    return [each["id"] for each in ledger.kept(str(data))]


def _settled_reasons(data: Path) -> list[str]:
    return [each["reason"] for each in ledger.settled(str(data), None)]


def _points_next(data: Path) -> str:
    outside = Outside({"CLAUDE_PLUGIN_DATA": str(data)}, "desktop", "")
    return points_main(["next"], io.StringIO(""), outside)[1]


def test_a_notice_whose_piece_is_under_way_with_no_pull_request_stays_kept(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice of a piece that the records hold under way, whose branch has no pull
        request.
    When waiting puts away the notices.
    Then the notice is still kept.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls())
    notice_id = ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _kept_ids(tmp_path) == [notice_id]


def test_a_notice_whose_piece_has_an_open_pull_request_stays_kept(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice of a piece under way whose branch has a merged and an open pull request.
    When waiting puts away the notices.
    Then the notice is still kept.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls("MERGED", "OPEN"))
    notice_id = ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _kept_ids(tmp_path) == [notice_id]


@pytest.mark.parametrize("state", ["MERGED", "CLOSED"])
def test_a_notice_whose_pull_request_ended_is_settled_and_never_handed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, state: str
) -> None:
    r"""Given a kept notice of a piece under way whose only pull request is merged or closed.
    When waiting puts away the notices.
    Then the notice is settled with a reason that says the pull request ended, and the ledger hands
        nothing.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls(state))
    ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _settled_reasons(tmp_path) == [
        "Its piece's work ended: the pull request of feat-x is merged or closed."
    ]
    assert ledger.hand(str(tmp_path)) == []


def test_a_notice_whose_piece_the_records_no_longer_hold_is_settled(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice of a piece that the records hold no piece under way for, while they hold
        another piece of the repository.
    When waiting puts away the notices.
    Then the notice is settled with a reason that says the records hold no such piece.
    """
    _records(tmp_path, "other-branch")
    _gh(tmp_path, monkeypatch, _pulls())
    ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _settled_reasons(tmp_path) == [
        "Its piece's work ended: the records hold no piece under way for owner/repo feat-x."
    ]


def test_a_notice_stays_kept_where_the_records_cant_be_read(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice, and no clone of the private repository on this computer.
    When waiting puts away the notices.
    Then the notice is still kept.
    """
    name.keep(str(tmp_path), "me/private")
    _gh(tmp_path, monkeypatch, _pulls())
    notice_id = ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _kept_ids(tmp_path) == [notice_id]


def test_a_notice_stays_kept_where_gh_cant_answer(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice of a piece under way, and gh failing.
    When waiting puts away the notices.
    Then the notice is still kept.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, "HTTP 502", code=1)
    notice_id = ledger.keep(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _kept_ids(tmp_path) == [notice_id]


def test_a_notice_of_no_piece_stays_kept(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    r"""Given a kept notice of a CI failure whose branch no session here runs, and a merged pull
        request.
    When waiting puts away the notices.
    Then the notice is still kept.
    """
    _records(tmp_path)
    _gh(tmp_path, monkeypatch, _pulls("MERGED"))
    failure = {
        "repository": "owner/repo",
        "branch": "feat-x",
        "pull": 3,
        "into": "main",
        "commit": "abc",
        "ci": "failed",
    }
    notice_id = ledger.keep(str(tmp_path), failure, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert _kept_ids(tmp_path) == [notice_id]


def test_a_notice_is_settled_once_a_later_turn_of_its_session_came(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept turn's end of a piece under way, and then the piece's session starting a turn.
    When waiting puts away the notices.
    Then the end is settled with a reason that says the session moved on past it.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls())
    ledger.keep(str(tmp_path), _TURN_END, _NOW)
    notice.keep_of_session(str(tmp_path), {**_TURN_END, "turn": "start"}, _NOW + 5)
    waiting.put_away_notices(str(tmp_path), _NOW + 6)
    assert _settled_reasons(tmp_path) == [
        "Its piece's session moved on past it: a later turn of the session came."
    ]


def test_a_notice_stays_kept_where_the_later_turn_is_of_another_piece(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept turn's end of one piece, and then another piece's session starting a turn.
    When waiting puts away the notices.
    Then the end is still kept.
    """
    _records(tmp_path, "feat-x", "feat-y")
    _gh(tmp_path, monkeypatch, _pulls())
    notice_id = ledger.keep(str(tmp_path), _TURN_END, _NOW)
    notice.keep_of_session(
        str(tmp_path), {**_TURN_END, "branch": "feat-y", "turn": "start"}, _NOW + 5
    )
    waiting.put_away_notices(str(tmp_path), _NOW + 6)
    assert _kept_ids(tmp_path) == [notice_id]


def test_a_turns_end_stays_kept_with_no_later_turn(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a turn's end that the hook kept as the piece's session's latest turn.
    When waiting puts away the notices.
    Then the end is still kept.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls())
    notice.keep_of_session(str(tmp_path), _TURN_END, _NOW)
    waiting.put_away_notices(str(tmp_path), _NOW + 1)
    assert len(_kept_ids(tmp_path)) == 1


def test_a_point_whose_piece_is_under_way_is_shown_by_points_next(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a point of a piece under way, from a conversation before this one.
    When points next runs.
    Then it prints the point.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls("OPEN"))
    point_id = store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    assert json.loads(_points_next(tmp_path))["id"] == point_id


@pytest.mark.parametrize("state", ["MERGED", "CLOSED"])
def test_a_point_whose_pull_request_ended_is_closed_and_not_shown(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, state: str
) -> None:
    r"""Given a waiting point of a piece whose only pull request is merged or closed.
    When points next runs.
    Then it prints nothing and the point lies in closed.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls(state))
    point_id = store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    assert _points_next(tmp_path) == ""
    assert [each["id"] for each in _closed(tmp_path)] == [point_id]


def test_an_open_point_whose_piece_the_records_no_longer_hold_is_closed(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a point that points next opened, of a piece that the records no longer hold.
    When points next runs again.
    Then it prints nothing and the point lies in closed.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls())
    point_id = store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    _points_next(tmp_path)
    os.remove(Path(clone.folder_of(str(tmp_path), "me/private")) / "work/owner/repo/feat-x.json")
    assert _points_next(tmp_path) == ""
    assert [each["id"] for each in _closed(tmp_path)] == [point_id]


def test_a_point_is_closed_once_a_later_turn_of_its_piece_came(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a waiting point of a piece under way, and then the piece's session starting a turn.
    When points next runs.
    Then it prints nothing and the point lies in closed.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls())
    point_id = store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    notice.keep_of_session(str(tmp_path), {**_TURN_END, "turn": "start"}, _NOW + 5)
    assert _points_next(tmp_path) == ""
    assert [each["id"] for each in _closed(tmp_path)] == [point_id]


def test_a_point_of_no_piece_is_shown_whatever_the_records_hold(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a point of pair's own trouble, and records that hold no piece.
    When points next runs.
    Then it prints the point.
    """
    _records(tmp_path)
    _gh(tmp_path, monkeypatch, _pulls("MERGED"))
    point_id = store.add(str(tmp_path), {"piece": None, "text": "t", "said": []}, _NOW)
    assert json.loads(_points_next(tmp_path))["id"] == point_id


def test_a_point_stays_where_gh_cant_answer(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a point of a piece under way, and gh failing.
    When points next runs.
    Then it prints the point.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, "HTTP 502", code=1)
    point_id = store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    assert json.loads(_points_next(tmp_path))["id"] == point_id


def test_a_poll_with_a_point_already_shown_asks_gh_nothing(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a point of a piece under way that points next already opened, and a gh that logs each
        call.
    When points next runs again.
    Then it prints nothing and gh was not called.
    """
    _records(tmp_path, "feat-x")
    _gh(tmp_path, monkeypatch, _pulls("OPEN"))
    calls = tmp_path / "calls"
    script = tmp_path / "bin" / "gh"
    script.write_text(f"#!/bin/sh\necho call >> {calls}\necho '{_pulls('OPEN')}'\n")
    store.add(str(tmp_path), {"piece": _PIECE, "text": "q", "said": []}, _NOW)
    _points_next(tmp_path)
    calls.unlink(missing_ok=True)
    assert _points_next(tmp_path) == ""
    assert not calls.exists()


def _closed(data: Path) -> list[dict[str, object]]:
    folder = data / "points" / "closed"
    return [json.loads(each.read_text()) for each in sorted(folder.iterdir())]
