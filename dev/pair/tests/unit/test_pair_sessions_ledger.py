"""The cases of sessions/ledger.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest
from records.fault import Refused
from sessions import ledger


def _told(branch: str = "feat-x") -> dict[str, object]:
    return {"repository": "owner/repo", "branch": branch, "turn": "end", "waits": True}


def _state(data: Path, state: str, notice_id: str) -> dict[str, object] | None:
    path = data / "notices" / state / f"{notice_id}.json"
    return json.loads(path.read_text()) if path.is_file() else None


def _folder(data: Path, state: str) -> list[str]:
    folder = data / "notices" / state
    return sorted(os.listdir(folder)) if folder.is_dir() else []


def test_keep_runs_two_notices_kept_at_the_nanoseconds_1(tmp_path: Path) -> None:
    r"""Given two notices kept at the nanoseconds 1 and 2.
    When keep runs for each.
    Then the ids sort in the order kept, each notice lies in kept/<id>.json with its fields and its
        id, and keep gives the id.
    """
    first = ledger.keep(str(tmp_path), _told("a"), 1)
    second = ledger.keep(str(tmp_path), _told("b"), 2)
    assert first < second
    assert _state(tmp_path, "kept", first) == {"id": first, **_told("a")}
    assert _state(tmp_path, "kept", second) == {"id": second, **_told("b")}


def test_both_run_two_keeps_at_the_same_nanosecond_from(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given two keeps at the same nanosecond from the processes 10 and 11.
    When both run.
    Then two different ids are given, and both notices lie in kept.
    """
    monkeypatch.setattr(os, "getpid", lambda: 10)
    first = ledger.keep(str(tmp_path), _told("a"), 5)
    monkeypatch.setattr(os, "getpid", lambda: 11)
    second = ledger.keep(str(tmp_path), _told("b"), 5)
    assert first != second
    assert len(_folder(tmp_path, "kept")) == 2


def test_hand_runs_three_kept_notices(tmp_path: Path) -> None:
    r"""Given three kept notices.
    When hand runs, and then runs again.
    Then the first gives the three in the order of their ids and each now lies in handed, kept holds
        none, and the second gives none.
    """
    data = str(tmp_path)
    ids = [ledger.keep(data, _told(str(at)), at) for at in (3, 1, 2)]
    handed = ledger.hand(data)
    assert [each["id"] for each in handed] == sorted(ids)
    assert _folder(tmp_path, "kept") == []
    assert len(_folder(tmp_path, "handed")) == 3
    assert ledger.hand(data) == []


def test_reopen_runs_two_handed_notices(tmp_path: Path) -> None:
    r"""Given two handed notices.
    When reopen runs, and then runs again.
    Then the first gives 2 and both lie in kept, and the second gives 0.
    """
    data = str(tmp_path)
    ledger.keep(data, _told("a"), 1)
    ledger.keep(data, _told("b"), 2)
    ledger.hand(data)
    assert ledger.reopen(data) == 2
    assert len(_folder(tmp_path, "kept")) == 2
    assert _folder(tmp_path, "handed") == []
    assert ledger.reopen(data) == 0


def test_openones_runs_one_notice_each_in_kept_handed_settled(tmp_path: Path) -> None:
    r"""Given one notice each in kept, handed, settled, and raised.
    When open_ones runs.
    Then it gives the kept and the handed one, oldest first, and not the settled or the raised one.
    """
    data = str(tmp_path)
    handed = ledger.keep(data, _told("handed"), 1)
    ledger.hand(data)
    settled = ledger.keep(data, _told("settled"), 2)
    raised = ledger.keep(data, _told("raised"), 3)
    kept = ledger.keep(data, _told("kept"), 4)
    ledger.settle(data, settled, "no need", 9)
    ledger.raise_(data, raised, "point-1")
    assert [each["id"] for each in ledger.open_ones(data)] == [handed, kept]


def test_settle_runs_an_open_notice(tmp_path: Path) -> None:
    r"""Given an open notice.
    When settle runs at the nanosecond 500 with a reason.
    Then the notice lies in settled with the reason and settledAt 500, and open_ones no longer holds
        it.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _told(), 1)
    ledger.settle(data, notice_id, "the user values speed", 500)
    assert _state(tmp_path, "settled", notice_id) == {
        "id": notice_id,
        **_told(),
        "reason": "the user values speed",
        "settledAt": 500,
    }
    assert _state(tmp_path, "kept", notice_id) is None
    assert ledger.open_ones(data) == []


def test_settle_runs_a_notice_already_settled(tmp_path: Path) -> None:
    r"""Given a notice already settled.
    When settle runs again.
    Then it refuses naming the state settled, and the notice is as it was.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _told(), 1)
    ledger.settle(data, notice_id, "first", 5)
    before = _state(tmp_path, "settled", notice_id)
    with pytest.raises(Refused, match="settled"):
        ledger.settle(data, notice_id, "second", 6)
    assert _state(tmp_path, "settled", notice_id) == before


def test_settle_runs_an_unknown_id_and_an_open_notice(tmp_path: Path) -> None:
    r"""Given an unknown id, and an open notice with an empty reason.
    When settle runs for each.
    Then each refuses, the first naming the id and the second naming reason, and the open notice
        stays open.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _told(), 1)
    with pytest.raises(Refused, match="no-such-id"):
        ledger.settle(data, "no-such-id", "why", 2)
    with pytest.raises(Refused, match="reason"):
        ledger.settle(data, notice_id, "  ", 2)
    assert [each["id"] for each in ledger.open_ones(data)] == [notice_id]


def test_raise_runs_an_open_notice(tmp_path: Path) -> None:
    r"""Given an open notice.
    When raise_ runs with a point id.
    Then the notice lies in raised with that point id.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _told(), 1)
    ledger.raise_(data, notice_id, "point-7")
    assert _state(tmp_path, "raised", notice_id) == {"id": notice_id, **_told(), "point": "point-7"}
    assert _state(tmp_path, "kept", notice_id) is None


def test_raise_runs_a_settled_notice(tmp_path: Path) -> None:
    r"""Given a settled notice.
    When raise_ runs.
    Then it refuses naming the state settled, and the notice is as it was.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _told(), 1)
    ledger.settle(data, notice_id, "why", 2)
    before = _state(tmp_path, "settled", notice_id)
    with pytest.raises(Refused, match="settled"):
        ledger.raise_(data, notice_id, "point-7")
    assert _state(tmp_path, "settled", notice_id) == before
    assert _folder(tmp_path, "raised") == []


def test_settled_runs_three_settled_notices_at_the_nanoseconds_100(tmp_path: Path) -> None:
    r"""Given three settled notices at the nanoseconds 100, 200, and 300.
    When settled runs with none, and then with 200.
    Then the first gives the three with their reasons, oldest first, and the second gives the
        notices at 200 and 300.
    """
    data = str(tmp_path)
    for at in (300, 100, 200):
        ledger.settle(data, ledger.keep(data, _told(str(at)), at), f"reason {at}", at)
    assert [(each["settledAt"], each["reason"]) for each in ledger.settled(data, None)] == [
        (100, "reason 100"),
        (200, "reason 200"),
        (300, "reason 300"),
    ]
    assert [each["settledAt"] for each in ledger.settled(data, 200)] == [200, 300]


def test_hand_runs_a_flat_file_noticesnamejson_left_by_an(tmp_path: Path) -> None:
    r"""Given a flat file notices/<name>.json left by an earlier pair.
    When hand runs.
    Then it gives that notice with the file name, less .json, as its id, as one read as kept.
    """
    folder = tmp_path / "notices"
    folder.mkdir()
    (folder / "00000000000000000009-77.json").write_text(json.dumps(_told()) + "\n")
    handed = ledger.hand(str(tmp_path))
    assert handed == [{"id": "00000000000000000009-77", **_told()}]
    assert not (folder / "00000000000000000009-77.json").exists()


def test_hand_runs_a_kept_notice_that_another_process_moved_first(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    r"""Given a kept notice that another process hands or reopens between the look and the move.
    When hand runs, and reopen runs for a handed one in the same case.
    Then each leaves that notice to the other process and gives nothing of it.
    """
    data = str(tmp_path)
    ledger.keep(data, _told(), 1)

    def gone(_: str, __: str) -> None:
        raise FileNotFoundError

    monkeypatch.setattr(os, "replace", gone)
    assert ledger.hand(data) == []
    assert ledger.reopen(data) == 0
    monkeypatch.undo()
    ledger.hand(data)
    monkeypatch.setattr(os, "replace", gone)
    assert ledger.reopen(data) == 0
