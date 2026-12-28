from __future__ import annotations

import re
from pathlib import Path

import pytest

CHECKS = Path(__file__).resolve().parents[2]
GLOBS = re.findall(
    r"'([^']+)'|\[([\w-]+)\]",
    (CHECKS / "ast-grep" / "sgconfig.yml").read_text().partition("languageGlobs:")[2],
)


@pytest.mark.parametrize("glob", [quoted or bare for quoted, bare in GLOBS])
def test_each_kind_of_file_that_the_comment_rules_read_is_searched_for_the_hiding_word(
    glob: str,
) -> None:
    """Given a kind of file that the comment rules read by a glob of their settings.
    When check.sh searches for the word that hides a comment from them.
    Then its search takes that kind."""
    check = (CHECKS / "check.sh").read_text()
    searched = check.partition("git grep -n --untracked")[2].partition(")")[0]
    assert glob in searched or f"*/bin/{glob}" in searched
