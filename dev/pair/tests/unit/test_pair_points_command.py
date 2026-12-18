"""The cases of points/command.py, each with its Given, When, and Then."""

from __future__ import annotations

import io
import json
from pathlib import Path

from points import store
from points.command import USAGE, main
from records.command import Outside

_PIECE: store.PieceRef = {"repository": "owner/repo", "branch": "feat-x"}


def _new(text: str, piece: store.PieceRef | None = _PIECE) -> store.NewPoint:
    return {"piece": piece, "text": text, "said": ["said"]}


def _points(data: Path, *argv: str) -> tuple[int, str, str]:
    return main(
        list(argv), io.StringIO(""), Outside({"CLAUDE_PLUGIN_DATA": str(data)}, "desktop", "")
    )


def _folder(data: Path, state: str) -> list[str]:
    folder = data / "points" / state
    return sorted(each.name for each in folder.iterdir()) if folder.is_dir() else []


def test_points_next_one_waiting_point(tmp_path: Path) -> None:
    r"""Given one waiting point.
    When points next runs.
    Then it prints its JSON line in the form of point.schema.json, exits 0, and the point lies in
        open.
    """
    point_id = store.add(str(tmp_path), _new("a"), 1)
    expected = json.dumps({"id": point_id, **_new("a")}) + "\n"
    assert _points(tmp_path, "next") == (0, expected, "")
    assert _folder(tmp_path, "open") == [f"{point_id}.json"]


def test_points_next_no_waiting_point(tmp_path: Path) -> None:
    r"""Given no waiting point.
    When points next runs.
    Then it prints nothing and exits 0.
    """
    assert _points(tmp_path, "next") == (0, "", "")


def test_points_next_a_point_open_and_one_waiting(tmp_path: Path) -> None:
    r"""Given a point open and one waiting.
    When points next runs with --again.
    Then it prints the open one's line.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    store.add(str(tmp_path), _new("b"), 2)
    store.next_(str(tmp_path), False)
    assert _points(tmp_path, "next") == (0, "", "")
    assert _points(tmp_path, "next", "--again") == (
        0,
        json.dumps({"id": first, **_new("a")}) + "\n",
        "",
    )


def test_points_close_an_open_point_that_holds_a_piece(tmp_path: Path) -> None:
    r"""Given an open point that holds a piece.
    When points close runs with its id.
    Then it exits 1, saying that the answer goes by session say --answers, and the point stays open.
    """
    point_id = store.add(str(tmp_path), _new("a"), 1)
    store.next_(str(tmp_path), False)
    code, printed, said = _points(tmp_path, "close", point_id)
    assert (code, printed) == (1, "")
    assert "--answers" in said
    assert _folder(tmp_path, "open") == [f"{point_id}.json"]


def test_points_close_an_open_point_that_holds_no_piece(tmp_path: Path) -> None:
    r"""Given an open point that holds no piece.
    When points close runs with its id.
    Then it exits 0 and the point lies in closed.
    """
    point_id = store.add(str(tmp_path), _new("trouble", None), 1)
    store.next_(str(tmp_path), False)
    assert _points(tmp_path, "close", point_id) == (0, "", "")
    assert _folder(tmp_path, "closed") == [f"{point_id}.json"]


def test_points_runs_the_verb_add_and_no_verb(tmp_path: Path) -> None:
    r"""Given the verb add, and no verb.
    When points runs with each.
    Then each exits 2 with the usage, and no point is made.
    """
    assert _points(tmp_path, "add") == (2, "", USAGE)
    assert _points(tmp_path) == (2, "", USAGE)
    assert _points(tmp_path, "next", "again") == (2, "", USAGE)
    assert _folder(tmp_path, "waiting") == []
    assert main(["next"], io.StringIO(""), Outside({}, "desktop", ""))[0] == 1


def test_points_list_an_open_and_a_waiting_point(tmp_path: Path) -> None:
    r"""Given an open and a waiting point.
    When points list runs.
    Then it prints the open one first, then the waiting one, each as one JSON line.
    """
    first = store.add(str(tmp_path), _new("a"), 1)
    second = store.add(str(tmp_path), _new("b"), 2)
    store.next_(str(tmp_path), False)
    lines = _points(tmp_path, "list")[1].splitlines()
    assert [json.loads(line)["id"] for line in lines] == [first, second]


def test_points_open_an_open_point_and_a_waiting_one(tmp_path: Path) -> None:
    r"""Given an open point and a waiting one.
    When points open runs.
    Then it prints the open one as one JSON line and nothing of the waiting one, and exits 0.
    With no point open it prints nothing and exits 0.
    """
    assert _points(tmp_path, "open") == (0, "", "")
    first = store.add(str(tmp_path), _new("a"), 1)
    store.add(str(tmp_path), _new("b"), 2)
    store.next_(str(tmp_path), False)
    assert _points(tmp_path, "open") == (0, json.dumps({"id": first, **_new("a")}) + "\n", "")
