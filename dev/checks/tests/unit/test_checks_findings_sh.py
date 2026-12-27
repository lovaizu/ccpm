from __future__ import annotations

import subprocess

import pytest
from checks_doubles import REPOSITORY, run


def held(kind: str, check: str) -> subprocess.CompletedProcess[str]:
    script = str(REPOSITORY / "dev/checks/scripts/findings.sh")
    return run(["sh", "-c", '. "$0"; held "$1" sh -c "$2"', script, kind, check])


@pytest.mark.parametrize(
    ("kind", "purpose"),
    [
        pytest.param("design", "a design to rethink, not a number to lower", id="design"),
        pytest.param("tests", "a\ndesign to rethink, not a test to add", id="tests"),
    ],
)
def test_a_finding_comes_with_what_its_check_is_for(kind: str, purpose: str) -> None:
    """Given whoever mends the code, a person or a subagent, who given only the findings swaps the
    words of each to clear it, and given what the check is for mends most from the facts, as the
    prose checks of lovaizu/repofiles found in Issue #17 of lovaizu/checks
    When a check fails
    Then what it is for comes before its findings, and its exit code is kept."""
    result = held(kind, "echo the-finding; exit 3")
    assert result.returncode == 3
    assert result.stdout.index(purpose) < result.stdout.index("the-finding")


def test_a_check_that_passes_says_only_what_it_said() -> None:
    """Given a check that passes
    When it runs
    Then its output comes alone."""
    result = held("design", "echo all-well")
    assert result.returncode == 0
    assert result.stdout == "all-well\n"
