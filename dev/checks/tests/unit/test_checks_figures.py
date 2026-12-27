from __future__ import annotations

import sys
from pathlib import Path

from checks_doubles import REPOSITORY, isolated_git_env, make_repository, run

FIGURE = "<svg>\n  <style>\n  .old {}\n  </style>\n</svg>\n"


def figures(worktree: Path, command: str) -> int:
    script = str(REPOSITORY / "dev/checks/scripts/figures.py")
    return run([sys.executable, script, command], worktree, isolated_git_env()).returncode


def test_each_figure_carries_a_copy_of_the_one_style(tmp_path: Path) -> None:
    """Given a figure, which a page shows through `<img>`, which reads no other file
    When figures.py writes the style
    Then the figure holds a copy of it in its own `<style>`, and passes the check."""
    (tmp_path / "dev/images").mkdir(parents=True)
    (tmp_path / "dev/images/figures.css").write_text(".box {}\n")
    (tmp_path / "figure.svg").write_text(FIGURE)
    make_repository(tmp_path)
    assert figures(tmp_path, "check") == 1
    assert figures(tmp_path, "write") == 0
    assert ".box {}" in (tmp_path / "figure.svg").read_text()
    assert figures(tmp_path, "check") == 0
