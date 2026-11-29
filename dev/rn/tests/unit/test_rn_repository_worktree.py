"""The unit cases of repository/worktree.py: `top`, the worktree a folder lies in, and none;
`new`, which makes the work's folder at the worktree's top, and work of the name already there;
and `works`, each work in the worktree newest first, whatever its steering holds, a folder of
another name passed over, and none in a folder outside git."""

from __future__ import annotations

import os
from typing import Any

import pytest
import rn_files
from fault import Missing, Wrong
from host import run
from place import WorkPlace
from repo_files import write_files
from repository.worktree import new, top, works

NAME = "20261126-invoice-from-statement"
OTHER = "20261127-invoice-rules"


@pytest.fixture
def worktree(tmp_path: Any) -> str:
    """The user's repository, checked out on the work's branch."""
    return rn_files.repository(str(tmp_path / "accounting"), "invoices")


def test_the_top_is_the_worktree_a_folder_lies_in(worktree: str) -> None:
    """Given a folder inside the worktree.
    When its top is asked.
    Then it's the worktree."""
    inner = os.path.join(worktree, "docs")
    os.makedirs(inner)
    assert top(inner, run) == worktree


def test_a_folder_outside_git_has_no_top(tmp_path: Any) -> None:
    """Given a folder that lies in no git worktree.
    When its top is asked.
    Then Missing is raised."""
    with pytest.raises(Missing, match="lies in no git worktree"):
        top(str(tmp_path), run)


def test_the_work_is_made_at_the_top_of_the_worktree(worktree: str) -> None:
    """Given the worktree.
    When the work is made in it.
    Then its folder lies there empty."""
    made = new(WorkPlace(worktree, NAME))
    assert os.listdir(made.folder) == []


def test_work_of_a_name_already_taken_is_refused(worktree: str) -> None:
    """Given the work made in the worktree.
    When work of the same name is made there again.
    Then Wrong is raised, saying to pick it up."""
    new(WorkPlace(worktree, NAME))
    with pytest.raises(Wrong, match="pick it up with /rn:up"):
        new(WorkPlace(worktree, NAME))


def test_the_work_of_the_worktree_is_found_newest_first(worktree: str) -> None:
    """Given a piece of work, a later one with no steering yet, an ended one, one of an rn before
    0.13.0 whose steering is in another form, one of another version, and a folder of another name
    in `.rn/`.
    When each piece of work is asked.
    Then each comes, the later first, as the orchestrator finds the one it's started for, and the
    other folder is passed over."""
    first = new(WorkPlace(worktree, NAME))
    rn_files.write_json(first.steering, rn_files.steering())
    later = new(WorkPlace(worktree, OTHER))
    ended = new(WorkPlace(worktree, "20261125-print"))
    rn_files.write_json(ended.steering, rn_files.steering(ids=(), stage="inspected"))
    earlier = new(WorkPlace(worktree, "20261124-receipts"))
    rn_files.write_json(earlier.steering, {"ost": {"target": "O1"}, "state": {"steps": []}})
    other = new(WorkPlace(worktree, "20261123-refunds"))
    rn_files.write_json(other.steering, {"rn": "0.0.1", "ost": {}})
    write_files(os.path.join(worktree, ".rn", "notes"), {"a.md": "a\n"})
    assert works(worktree, run) == [later, first, ended, earlier, other]


def test_a_worktree_with_no_work_holds_none(worktree: str, tmp_path: Any) -> None:
    """Given a worktree with no `.rn/`, and a folder outside git.
    When the work is asked.
    Then there are none."""
    assert works(worktree, run) == []
    assert works(str(tmp_path), run) == []
