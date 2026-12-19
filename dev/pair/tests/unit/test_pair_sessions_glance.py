"""The cases of sessions/glance.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from pathlib import Path

from points import store
from records import clone, name
from sessions import glance, register
from sessions.register import Piece, Session

_MINUTE = 60 * 10**9


def _session(data: Path, branch: str, repository: str = "owner/repo") -> None:
    piece = Piece(repository, branch, "/checkout")
    register.write(str(data), Session(piece, f"/worktree/{branch}", "claude", {}))


def _kept_piece(data: Path, branch: str, record: dict[str, object]) -> None:
    """A piece's record in the clone of the private repository, as records keeps it."""
    name.keep(str(data), "me/private")
    work = Path(clone.folder_of(str(data), "me/private")) / "work" / "owner" / "repo"
    path = work / f"{branch}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(record))


def _on_no_computer(progress: str | None = None) -> dict[str, object]:
    return {"computer": None, "waiting": True, "pushed": True, "progress": progress}


def _stage_file(data: Path, branch: str, repository: str = "owner/repo") -> Path:
    return data / "stages" / repository / f"{branch}.json"


def _held(data: Path, branch: str) -> object:
    return json.loads(_stage_file(data, branch).read_text())


def _point(data: Path, branch: str, now_ns: int) -> None:
    piece = {"repository": "owner/repo", "branch": branch}
    store.add(str(data), {"piece": piece, "text": "q", "said": []}, now_ns)


def test_stageto_runs_a_piece_with_no_stage_file_at(tmp_path: Path) -> None:
    r"""Given a piece with no stage file at the nanosecond 0 and then the nanosecond 60e9.
    When stage_to runs for working at 0, and then stage_to runs for settling at 60e9.
    Then the stage file holds { stage: "settling", since: 60e9 }, and lines at 120e9 gives one line
        of stage settling and minutesInStage 1.
    """
    data = str(tmp_path)
    _session(tmp_path, "feat-x")
    glance.stage_to(data, "owner/repo", "feat-x", "working", 0)
    glance.stage_to(data, "owner/repo", "feat-x", "settling", 60 * 10**9)
    assert _held(tmp_path, "feat-x") == {"stage": "settling", "since": 60 * 10**9}
    [line] = glance.lines(data, 120 * 10**9)
    assert (line.stage, line.minutesInStage) == ("settling", 1)


def test_stageto_runs_a_piece_whose_stage_file_holds_working(tmp_path: Path) -> None:
    r"""Given a piece whose stage file holds working since 0.
    When stage_to runs for working at 90e9.
    Then since stays 0, and lines at 90e9 gives minutesInStage 1.
    """
    data = str(tmp_path)
    _session(tmp_path, "feat-x")
    glance.stage_to(data, "owner/repo", "feat-x", "working", 0)
    glance.stage_to(data, "owner/repo", "feat-x", "working", 90 * 10**9)
    assert _held(tmp_path, "feat-x") == {"stage": "working", "since": 0}
    assert [each.minutesInStage for each in glance.lines(data, 90 * 10**9)] == [1]


def test_stageto_runs_a_piece_on_the_branch_featx_of(tmp_path: Path) -> None:
    r"""Given a piece on the branch "feat/x" of owner/repo.
    When stage_to runs for working.
    Then the file lies at stages/owner/repo/feat/x.json and lines reads it back with the name
        "feat/x".
    """
    data = str(tmp_path)
    _session(tmp_path, "feat/x")
    glance.stage_to(data, "owner/repo", "feat/x", "working", 0)
    assert (tmp_path / "stages" / "owner" / "repo" / "feat" / "x.json").is_file()
    assert [each.name for each in glance.lines(data, 0)] == ["feat/x"]


def test_lines_runs_sessions_whose_stage_files_hold_working_settling(
    tmp_path: Path,
) -> None:
    r"""Given sessions whose stage files hold working, settling, restarting, and stopped.
    When lines runs.
    Then it gives one line for each, with that stage and its name, in the order of repository and
        branch.
    """
    data = str(tmp_path)
    stages: dict[str, glance.Stage] = {
        "d": "working",
        "a": "settling",
        "c": "restarting",
        "b": "stopped",
    }
    for branch, stage in stages.items():
        _session(tmp_path, branch)
        glance.stage_to(data, "owner/repo", branch, stage, 0)
    assert [(each.name, each.stage) for each in glance.lines(data, 0)] == [
        ("a", "settling"),
        ("b", "stopped"),
        ("c", "restarting"),
        ("d", "working"),
    ]


def test_lines_runs_a_piece_whose_stage_file_holds_stopped(tmp_path: Path) -> None:
    r"""Given a piece whose stage file holds stopped and which has a waiting point, and one that has
        an open point.
    When lines runs.
    Then both lines are of stage "asks-you" with minutesInStage counted from when the point was
        added.
    """
    data = str(tmp_path)
    for branch in ("waiting", "open"):
        _session(tmp_path, branch)
        glance.stage_to(data, "owner/repo", branch, "stopped", 0)
    _point(tmp_path, "open", 2 * _MINUTE)
    store.next_(data, False)
    _point(tmp_path, "waiting", 3 * _MINUTE)
    store.add(data, {"piece": None, "text": "pair's own trouble", "said": []}, 4 * _MINUTE)
    lines = glance.lines(data, 5 * _MINUTE)
    assert [(each.name, each.stage, each.minutesInStage) for each in lines] == [
        ("open", "asks-you", 3),
        ("waiting", "asks-you", 2),
    ]


def test_lines_runs_a_stage_file_that_holds_since_0(tmp_path: Path) -> None:
    r"""Given a stage file that holds since 0, and now 59.999 s, then 60 s, then 179 s.
    When lines runs for each now.
    Then minutesInStage is 0, 1, and 2.
    """
    data = str(tmp_path)
    _session(tmp_path, "feat-x")
    glance.stage_to(data, "owner/repo", "feat-x", "working", 0)
    now = [59_999_000_000, 60 * 10**9, 179 * 10**9]
    assert [glance.lines(data, each)[0].minutesInStage for each in now] == [0, 1, 2]


def test_lines_runs_a_session_on_this_computer_that_has(tmp_path: Path) -> None:
    r"""Given a session on this computer that has no stage file.
    When lines runs at any time.
    Then it gives one line of stage "working" and minutesInStage 0.
    """
    _session(tmp_path, "feat-x")
    [line] = glance.lines(str(tmp_path), 99 * _MINUTE)
    assert (line.stage, line.minutesInStage) == ("working", 0)


def test_lines_runs_no_session_on_this_computer_and_a(tmp_path: Path) -> None:
    r"""Given no session on this computer, and a piece whose session has ended but whose stage file
        is left.
    When lines runs.
    Then it gives no line.
    """
    data = str(tmp_path)
    assert glance.lines(data, 0) == []
    _stage_file(tmp_path, "gone").parent.mkdir(parents=True)
    _stage_file(tmp_path, "gone").write_text('{"stage": "working", "since": 0}')
    assert glance.lines(data, 0) == []


def test_lines_runs_a_piece_that_runs_on_no_computer(tmp_path: Path) -> None:
    r"""Given a piece whose record in the clone of the private repository holds computer null and
        the progress "The export is built; CI of #12 failed on lint.", a piece of another computer,
        and a session on this computer.
    When lines runs.
    Then it gives the session's line, then one line of the stopped piece, with stage "stopped",
        minutesInStage null, and that progress, and none of the piece of another computer.
    """
    _session(tmp_path, "running")
    progress = "The export is built; CI of #12 failed on lint."
    _kept_piece(tmp_path, "stopped", _on_no_computer(progress))
    _kept_piece(tmp_path, "elsewhere", {"computer": "other", "waiting": True, "pushed": True})
    lines = glance.lines(str(tmp_path), 0)
    assert [each._asdict() for each in lines] == [
        {"name": "running", "stage": "working", "minutesInStage": 0, "progress": None},
        {
            "name": "stopped",
            "stage": "stopped",
            "minutesInStage": None,
            "progress": progress,
        },
    ]


def test_lines_runs_a_piece_on_no_computer_with_a_point(tmp_path: Path) -> None:
    r"""Given a piece that runs on no computer, with no progress and a point added at 2 min.
    When lines runs at 5 min.
    Then its line has stage "asks-you", minutesInStage 3, and progress null.
    """
    _kept_piece(tmp_path, "stopped", _on_no_computer())
    _point(tmp_path, "stopped", 2 * _MINUTE)
    [line] = glance.lines(str(tmp_path), 5 * _MINUTE)
    assert (line.stage, line.minutesInStage, line.progress) == ("asks-you", 3, None)


def test_lines_runs_no_private_repository_named_or_a_record_half(
    tmp_path: Path,
) -> None:
    r"""Given no private repository named on this computer, and then a named one whose record of a
        piece isn't a piece's record.
    When lines runs for each.
    Then it gives no line, as the next look reads the record whole.
    """
    assert glance.lines(str(tmp_path), 0) == []
    _kept_piece(tmp_path, "half", _on_no_computer())
    private = Path(clone.folder_of(str(tmp_path), "me/private"))
    (private / "work/owner/repo/half.json").write_text("{")
    assert glance.lines(str(tmp_path), 0) == []
