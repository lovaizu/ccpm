from __future__ import annotations

from typing import Any

import git
import pytest
from fault import CantRun
from sessions_bench import git as run_git


def _write_and_commit(folder: str, text: str) -> None:
    with open(f"{folder}/README.md", "w", encoding="utf-8") as f:
        f.write(text)
    run_git(folder, "add", "README.md")
    run_git(folder, "commit", "--quiet", "--message", text)


def test_a_git_failure_told_on_stdout_gives_those_words(tmp_path: Any):
    """Given two branches that changed the same line of a file
    When git merges one into the other
    Then it can't run, and says the conflicting file, which git tells on stdout"""
    folder = str(tmp_path)
    run_git(folder, "init", "--quiet", "--initial-branch=main")
    _write_and_commit(folder, "first")
    run_git(folder, "checkout", "--quiet", "-b", "other")
    _write_and_commit(folder, "theirs")
    run_git(folder, "checkout", "--quiet", "main")
    _write_and_commit(folder, "ours")
    with pytest.raises(CantRun, match="CONFLICT .* Merge conflict in README.md"):
        git.must(folder, "merge", "other")
