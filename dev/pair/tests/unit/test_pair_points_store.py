"""The cases of points/store.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest
from points import store
from records.fault import Refused

_PIECE: store.PieceRef = {"repository": "owner/repo", "branch": "feat-x"}


def _new(text: str = "q", piece: store.PieceRef | None = _PIECE) -> store.NewPoint:
    return {"piece": piece, "text": text, "said": ["one", "two"]}


def _folder(data: Path, state: str) -> list[str]:
    folder = data / "points" / state
    return sorted(os.listdir(folder)) if folder.is_dir() else []


def test_add_runs_two_points_added_at_the_nanoseconds_1(tmp_path: Path) -> None:
    r"""Given two points added at the nanoseconds 1 and 2.
    When add runs for each.
    Then each lies in waiting/<id>.json with its piece, text, and said texts, the ids sort in the
        order added, and each id is given.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    second = store.add(str(tmp_path), _new("b"), 2)
    assert first < second
    waiting = tmp_path / "points" / "waiting"
    assert json.loads((waiting / f"{first}.json").read_text()) == {"id": first, **_new("a")}
    assert json.loads((waiting / f"{second}.json").read_text()) == {"id": second, **_new("b")}


def test_next_runs_two_waiting_points_and_none_open(tmp_path: Path) -> None:
    r"""Given two waiting points and none open.
    When next_ runs.
    Then it gives the older with its fields and it lies in open, and the other still waits.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    second = store.add(str(tmp_path), _new("b"), 2)
    assert store.next_(str(tmp_path), False) == {"id": first, **_new("a")}
    assert _folder(tmp_path, "open") == [f"{first}.json"]
    assert _folder(tmp_path, "waiting") == [f"{second}.json"]


def test_next_runs_no_waiting_point(tmp_path: Path) -> None:
    r"""Given no waiting point.
    When next_ runs.
    Then it gives none.
    """
    assert store.next_(str(tmp_path), False) is None


def test_next_runs_a_point_open_and_two_waiting(tmp_path: Path) -> None:
    r"""Given a point open and two waiting.
    When next_ runs.
    Then it gives none, and no point moves.
    """
    store.add(str(tmp_path), _new("a"), 1)
    store.add(str(tmp_path), _new("b"), 2)
    store.add(str(tmp_path), _new("c"), 3)
    store.next_(str(tmp_path), False)
    before = (_folder(tmp_path, "open"), _folder(tmp_path, "waiting"))
    assert store.next_(str(tmp_path), False) is None
    assert (_folder(tmp_path, "open"), _folder(tmp_path, "waiting")) == before


def test_next_runs_a_point_open(tmp_path: Path) -> None:
    r"""Given a point open.
    When next_ runs with again true.
    Then it gives the open one, and no point moves.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    store.next_(str(tmp_path), False)
    assert store.next_(str(tmp_path), True) == {"id": first, **_new("a")}
    assert _folder(tmp_path, "open") == [f"{first}.json"]


def test_next_runs_no_point_open_and_two_waiting(tmp_path: Path) -> None:
    r"""Given no point open and two waiting.
    When next_ runs with again true.
    Then it gives the older, which lies in open.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    second = store.add(str(tmp_path), _new("b"), 2)
    assert store.next_(str(tmp_path), True) == {"id": first, **_new("a")}
    assert _folder(tmp_path, "open") == [f"{first}.json"]
    assert _folder(tmp_path, "waiting") == [f"{second}.json"]


def test_close_runs_an_open_point_of_the_piece_ownerrepo(tmp_path: Path) -> None:
    r"""Given an open point of the piece owner/repo feat-x.
    When close runs at the nanosecond 50 with that piece.
    Then the point lies in closed with closedAt 50.
    """
    first = store.add(str(tmp_path), _new(), 1)
    store.next_(str(tmp_path), False)
    store.close(str(tmp_path), first, _PIECE, 50)
    closed = json.loads((tmp_path / "points" / "closed" / f"{first}.json").read_text())
    assert closed == {"id": first, **_new(), "closedAt": 50}
    assert _folder(tmp_path, "open") == []


def test_close_runs_a_point_that_is_not_open_and(tmp_path: Path) -> None:
    r"""Given a point that is not open, and an open one of another piece.
    When close runs for each.
    Then each refuses, naming the state and the piece, and moves nothing.
    """
    data = str(tmp_path)
    waiting = store.add(data, _new("a"), 1)
    with pytest.raises(Refused, match="isn't open"):
        store.close(data, waiting, _PIECE, 5)
    store.next_(data, False)
    other: store.PieceRef = {"repository": "owner/repo", "branch": "other"}
    with pytest.raises(Refused, match="feat-x"):
        store.close(data, waiting, other, 5)
    assert _folder(tmp_path, "open") == [f"{waiting}.json"]
    assert _folder(tmp_path, "closed") == []


def test_close_runs_an_open_point_that_holds_a_piece(tmp_path: Path) -> None:
    r"""Given an open point that holds a piece.
    When close runs with no piece.
    Then it refuses and the point stays open.
    """
    first = store.add(str(tmp_path), _new(), 1)
    store.next_(str(tmp_path), False)
    with pytest.raises(Refused, match="--answers"):
        store.close(str(tmp_path), first, None, 5)
    assert _folder(tmp_path, "open") == [f"{first}.json"]


def test_close_runs_an_open_point_that_holds_no_piece(tmp_path: Path) -> None:
    r"""Given an open point that holds no piece.
    When close runs with no piece.
    Then the point lies in closed.
    """
    first = store.add(str(tmp_path), _new(piece=None), 1)
    store.next_(str(tmp_path), False)
    with pytest.raises(Refused, match="holds no piece"):
        store.held(str(tmp_path), first, _PIECE)
    store.close(str(tmp_path), first, None, 5)
    assert _folder(tmp_path, "closed") == [f"{first}.json"]


def test_next_runs_a_point_closed_and_one_waiting(tmp_path: Path) -> None:
    r"""Given a point closed and one waiting.
    When next_ runs.
    Then it gives the waiting one.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    second = store.add(str(tmp_path), _new("b"), 2)
    store.next_(str(tmp_path), False)
    store.close(str(tmp_path), first, _PIECE, 5)
    assert store.next_(str(tmp_path), False) == {"id": second, **_new("b")}


def test_listing_runs_one_open_point_and_two_waiting(tmp_path: Path) -> None:
    r"""Given one open point and two waiting.
    When listing runs.
    Then it gives the open one first and then the waiting ones in order, and no closed point.
    """
    data = str(tmp_path)
    done = store.add(data, _new("done"), 0)
    store.next_(data, False)
    store.close(data, done, _PIECE, 1)
    ids = [store.add(data, _new(each), at) for at, each in ((1, "a"), (2, "b"), (3, "c"))]
    store.next_(data, False)
    assert [each["id"] for each in store.listing(data)] == ids


def test_opened_runs_an_open_point_and_a_waiting_one(tmp_path: Path) -> None:
    r"""Given an open point and a waiting one.
    When opened runs.
    Then it gives the open one with its fields and moves nothing; with none open it gives none.
    """
    assert store.opened(str(tmp_path)) is None
    first = store.add(str(tmp_path), _new("a"), 1)
    store.add(str(tmp_path), _new("b"), 2)
    store.next_(str(tmp_path), False)
    assert store.opened(str(tmp_path)) == {"id": first, **_new("a")}
    assert len(_folder(tmp_path, "waiting")) == 1
