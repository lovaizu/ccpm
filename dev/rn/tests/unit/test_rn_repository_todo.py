from __future__ import annotations

import os
from typing import Any

import pytest
import rn_files
from fault import Missing
from host import run
from place import WorkPlace
from repo_files import git, write_files
from repository import todo
from repository.todo import MARK, left

NAME = "20261126-invoice-from-statement"


@pytest.fixture
def made(tmp_path: Any) -> WorkPlace:
    return rn_files.work_with_origin(str(tmp_path), NAME)


def committed(work: WorkPlace, files: dict[str, str]) -> None:
    write_files(work.worktree, files)
    git(work.worktree, "add", "-A")
    git(work.worktree, "commit", "-q", "-m", "invoice")


def test_each_todo_the_work_adds_is_found_with_its_place(made: WorkPlace) -> None:
    """Given a TODO committed on the work's branch, one changed in the worktree since, and one in a
    file not yet added.
    When the TODOs left are asked.
    Then each is given as its path and line, with the line's words."""
    committed(made, {"README.md": f"# Accounting\n\n{MARK} how to print one.\n"})
    committed(made, {"docs/guide.md": "# Guide\n"})
    write_files(made.worktree, {"docs/guide.md": f"# Guide\n\n{MARK} the rules.\n"})
    write_files(made.worktree, {"invoice/__main__.py": f"# {MARK} print it\n"})
    assert left(made.worktree, run) == [
        f"README.md:3: {MARK} how to print one.",
        f"docs/guide.md:3: {MARK} the rules.",
        f"invoice/__main__.py:1: # {MARK} print it",
    ]


def test_a_plain_todo_that_the_work_adds_is_passed_over(made: WorkPlace) -> None:
    """Given a line marked plain `TODO:` committed on the work's branch, as a library that a build
    brings in holds one that someone else wrote.
    When the TODOs left are asked.
    Then there are none, as only rn's own mark is a part that a later task makes."""
    committed(made, {"site/mermaid.js": "// TODO: Fix this hack\n"})
    assert left(made.worktree, run) == []


def test_a_mark_that_names_rn_without_its_repository_is_passed_over(made: WorkPlace) -> None:
    """Given a line marked `TODO(rn):` committed on the work's branch.
    When the TODOs left are asked.
    Then there are none, as a bare `rn` can be someone's nickname."""
    committed(made, {"invoice/__main__.py": "# TODO(rn): ask about the totals\n"})
    assert left(made.worktree, run) == []


def test_the_source_that_defines_the_mark_holds_it_on_no_line(made: WorkPlace) -> None:
    """Given the work that adds the source of rn's own that defines the mark, as a work that
    changes rn does.
    When the TODOs left are asked.
    Then there are none, as a line that held the mark whole would stop that work's hand-over."""
    with open(todo.__file__, encoding="utf-8") as f:
        committed(made, {"todo.py": f.read()})
    assert left(made.worktree, run) == []


def test_a_todo_that_isnt_the_works_is_passed_over(made: WorkPlace) -> None:
    """Given a mark that the default branch already holds, one in the work's folder, and words that
    only name the mark.
    When the TODOs left are asked.
    Then there are none, as only what the work adds to its deliverables is left to fill."""
    top = os.path.join(os.path.dirname(made.worktree), "accounting")
    committed(WorkPlace(top, NAME), {"NOTES.md": f"{MARK} an old note\n"})
    git(top, "push", "-q", "origin", "main")
    git(made.worktree, "fetch", "-q", "origin")
    git(made.worktree, "merge", "-q", "origin/main")
    write_files(made.folder, {"notes.md": f"{MARK} ask the accountants\n"})
    committed(made, {"README.md": f"# Accounting\n\nNo `{MARK}` is left.\n"})
    assert left(made.worktree, run) == []


def test_a_remote_that_names_no_default_branch_is_missing(made: WorkPlace) -> None:
    """Given the worktree whose remote names no default branch.
    When the TODOs left are asked.
    Then Missing is raised, saying how to name it."""
    git(made.worktree, "remote", "set-head", "origin", "--delete")
    with pytest.raises(Missing, match="git remote set-head origin --auto"):
        left(made.worktree, run)
