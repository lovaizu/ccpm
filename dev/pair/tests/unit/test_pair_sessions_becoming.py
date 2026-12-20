"""The cases of sessions/becoming.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from points import store
from records import clone, name
from records.fault import Refused
from sessions import becoming, ledger, register
from sessions.point_input import OptionInput, PointInput, text_of
from sessions.register import MENDS, Piece, Session

_POINT = PointInput(
    "Merge feat-x?",
    [OptionInput("Merge", "it goes to main"), OptionInput("Wait", "it stays open")],
    2,
    "CI has not run.",
)


_ROLE = {
    "role": "evaluator",
    "repository": "owner/repo",
    "branch": "feat-x",
    "session": "s1",
}


_CI = {"repository": "owner/repo", "branch": "feat-x", "pull": 12, "into": "main", "commit": "abc"}


def _turn(said: list[str]) -> dict[str, object]:
    return {
        "repository": "owner/repo",
        "branch": "feat-x",
        "turn": "end",
        "waits": True,
        "message": "I am done; merge?",
        "said": said,
    }


def _waiting(data: Path) -> list[dict[str, object]]:
    return [
        json.loads(path.read_text()) for path in sorted((data / "points" / "waiting").iterdir())
    ]


def test_raiseagentspoint_runs_an_open_notice_of_a_piece_a(tmp_path: Path) -> None:
    r"""Given an open notice of a piece, a whole point from the notice agent, and the texts of the
        piece's last turn.
    When raise_agents_point runs.
    Then a waiting point holds the piece, the text that text_of composed, and the turn's texts, the
        ledger holds the notice as raised with that point's id, and the id is given.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _turn(["one", "two"]), 1)
    point_id = becoming.raise_agents_point(data, notice_id, _POINT, 5)
    assert _waiting(tmp_path) == [
        {
            "id": point_id,
            "piece": {"repository": "owner/repo", "branch": "feat-x"},
            "text": text_of(_POINT),
            "said": ["one", "two"],
        }
    ]
    raised = tmp_path / "notices" / "raised" / f"{notice_id}.json"
    assert json.loads(raised.read_text())["point"] == point_id


def test_raiseascame_runs_two_open_notices_and_a_settled_one(tmp_path: Path) -> None:
    r"""Given two open notices and a settled one.
    When raise_as_came runs with the three ids.
    Then a point is made for each open notice with the notice's own message and the turn's texts,
        the settled one is left alone, and the ids of the two points are given.
    """
    data = str(tmp_path)
    first = ledger.keep(data, _turn(["a"]), 1)
    second = ledger.keep(data, {**_turn(["b"]), "message": None, "trouble": "gh failed"}, 2)
    third = ledger.keep(data, _turn(["c"]), 3)
    ledger.settle(data, third, "not needed", 4)
    silent = ledger.keep(data, {**_turn(["d"]), "message": None}, 5)
    made = becoming.raise_as_came(data, [first, second, third, silent], 9, "en")
    assert [(each["text"], each["said"]) for each in _waiting(tmp_path)] == [
        ("I am done; merge?", ["a"]),
        ("gh failed", ["b"]),
        ("owner/repo feat-x needs you.", ["d"]),
    ]
    assert made == [each["id"] for each in _waiting(tmp_path)]
    assert [each["id"] for each in ledger.settled(data, None)] == [third]


def test_raiseascame_runs_a_ci_notice_that_holds_no_piece(tmp_path: Path) -> None:
    r"""Given a CI notice of a branch that no session here runs on, and a role's end that holds the
        piece the role was started for.
    When raise_as_came runs with their ids.
    Then the CI point holds no piece and a text that names its repository and its pull request,
        and the role's point holds the role's piece.
    """
    data = str(tmp_path)
    ci = {
        "repository": "owner/repo",
        "branch": "feat-x",
        "pull": 12,
        "into": "main",
        "commit": "abc",
        "ci": "failed",
        "checks": ["tests"],
    }
    role = {**_ROLE, "message": None}
    becoming.raise_as_came(data, [ledger.keep(data, ci, 1), ledger.keep(data, role, 2)], 5, "en")
    ci_point, role_point = _waiting(tmp_path)
    assert ci_point["piece"] is None
    assert ci_point["text"] == "owner/repo pull request 12 (feat-x): CI failed."
    assert role_point["piece"] == {"repository": "owner/repo", "branch": "feat-x"}
    assert role_point["text"] == "The evaluator ended with no word."


def test_raiseascame_runs_each_notice_that_says_nothing_of_its_own_in_japanese(
    tmp_path: Path,
) -> None:
    r"""Given a turn notice, a failed and a passed CI notice, and a role's end, none with a word of
        its own.
    When raise_as_came runs with the language "ja".
    Then each point's text is Japanese and holds the repository, the branch, and the pull request.
    """
    data = str(tmp_path)
    ci = {
        "repository": "owner/repo",
        "branch": "feat-x",
        "pull": 12,
        "into": "main",
        "commit": "abc",
        "ci": "failed",
    }
    turn = {**_turn([]), "message": None}
    role = {**_ROLE, "message": None}
    ids = [
        ledger.keep(data, turn, 1),
        ledger.keep(data, ci, 2),
        ledger.keep(data, {**ci, "ci": "passed"}, 3),
        ledger.keep(data, role, 4),
    ]
    becoming.raise_as_came(data, ids, 9, "ja")
    assert [each["text"] for each in _waiting(tmp_path)] == [
        "owner/repo の feat-x があなたを待っています。",
        "owner/repo のプルリクエスト 12（feat-x）: CI が失敗しました。",
        "owner/repo のプルリクエスト 12（feat-x）: CI が通りました。",
        "evaluator が何も言わずに終わりました。",
    ]


def test_raisetrouble_runs_a_text_of_pairs_own_trouble(tmp_path: Path) -> None:
    r"""Given a text of pair's own trouble.
    When raise_trouble runs.
    Then a waiting point with no piece, that text, and no said text is made and its id given.
    """
    point_id = becoming.raise_trouble(str(tmp_path), "the wait could not be read", 3)
    assert _waiting(tmp_path) == [
        {"id": point_id, "piece": None, "text": "the wait could not be read", "said": []}
    ]


def test_raiseagentspoint_runs_a_notice_that_is_not_open(tmp_path: Path) -> None:
    r"""Given a notice that is not open.
    When raise_agents_point runs.
    Then it refuses, no point is made, and the notice's state is as it was.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _turn([]), 1)
    ledger.settle(data, notice_id, "why", 2)
    with pytest.raises(Refused, match="settled"):
        becoming.raise_agents_point(data, notice_id, _POINT, 3)
    assert store.listing(data) == []
    assert [each["id"] for each in ledger.settled(data, None)] == [notice_id]


def test_raiseascame_runs_a_ci_notice_of_a_branch_that_a_session_runs_on(tmp_path: Path) -> None:
    r"""Given a session of a piece that runs here, and a CI notice of its branch.
    When raise_as_came runs with the notice's id.
    Then the point holds that piece.
    """
    data = str(tmp_path)
    piece = Piece("owner/repo", "feat-x", "/checkout")
    register.write(data, Session(piece, "/worktree", "claude", {}))
    ci = {**_CI, "ci": "failed", "checks": ["tests"]}
    becoming.raise_as_came(data, [ledger.keep(data, ci, 1)], 5, "en")
    assert _waiting(tmp_path)[0]["piece"] == {"repository": "owner/repo", "branch": "feat-x"}


def test_raiseascame_runs_a_ci_notice_of_a_mend_s_branch(tmp_path: Path) -> None:
    r"""Given a mend registered here for a failing branch, and a CI notice of the mend's branch.
    When raise_as_came runs with the notice's id.
    Then the point holds the failing branch's piece, whose session takes the mend in.
    """
    data = str(tmp_path)
    mend = Piece("owner/repo", "mend-x", "/checkout")
    register.write(data, Session(mend, "/worktree", "claude", {}), MENDS)
    ci = {**_CI, "branch": "mend-x", "into": "feat-x", "ci": "failed", "checks": ["tests"]}
    becoming.raise_as_came(data, [ledger.keep(data, ci, 1)], 5, "en")
    assert _waiting(tmp_path)[0]["piece"] == {"repository": "owner/repo", "branch": "feat-x"}


def test_raiseagentspoint_refuses_a_ci_failure_of_a_piece_that_a_session_runs_on(
    tmp_path: Path,
) -> None:
    r"""Given a session of a piece that runs here, and a notice of its branch's CI failure.
    When raise_agents_point runs with the notice's id.
    Then it refuses, as each failure gets its mend with nothing asked, and no point is made.
    """
    data = str(tmp_path)
    register.write(data, Session(Piece("owner/repo", "feat-x", "/checkout"), "/w", "claude", {}))
    notice_id = ledger.keep(data, {**_CI, "ci": "failed", "checks": ["tests"]}, 1)
    with pytest.raises(Refused, match="nothing asked"):
        becoming.raise_agents_point(data, notice_id, _POINT, 3)
    assert store.listing(data) == []


def test_raiseagentspoint_runs_a_ci_failure_that_waits_with_a_piece_on_no_computer(
    tmp_path: Path,
) -> None:
    r"""Given a piece whose record holds computer null, and a notice of its branch's CI failure.
    When raise_agents_point runs with the notice's id.
    Then the point is made, as the piece starts again only on the user's word.
    """
    data = str(tmp_path)
    name.keep(data, "me/private")
    work = Path(clone.folder_of(data, "me/private")) / "work" / "owner" / "repo"
    work.mkdir(parents=True)
    (work / "feat-x.json").write_text(
        json.dumps({"computer": None, "waiting": True, "pushed": True, "progress": None})
    )
    notice_id = ledger.keep(data, {**_CI, "ci": "failed", "checks": ["tests"]}, 1)
    becoming.raise_agents_point(data, notice_id, _POINT, 3)
    assert len(store.listing(data)) == 1


def test_raiseascame_runs_a_notice_whose_said_holds_its_message(tmp_path: Path) -> None:
    r"""Given an open notice whose said holds its message as the last text of the turn.
    When raise_as_came runs with its id.
    Then the point's text is the message and its said holds the other texts, so the message shows
        once.
    """
    data = str(tmp_path)
    notice_id = ledger.keep(data, _turn(["first", "I am done; merge?"]), 1)
    becoming.raise_as_came(data, [notice_id], 5, "en")
    assert [(each["text"], each["said"]) for each in _waiting(tmp_path)] == [
        ("I am done; merge?", ["first"])
    ]
