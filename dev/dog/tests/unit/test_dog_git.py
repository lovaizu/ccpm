from __future__ import annotations

from typing import Any

import git
import pytest
from fault import CantRun


def test_a_failure_that_git_tells_on_stdout_alone_stops_with_those_words(tmp_path: Any):
    """Given a repository with nothing added to commit, which git tells on stdout
    When a script has git commit there
    Then it stops with git's words"""
    git.must(str(tmp_path), "init", "--quiet", "--initial-branch=main")
    with pytest.raises(CantRun, match="nothing added to commit"):
        git.must(str(tmp_path), "commit", "--message", "nothing")
