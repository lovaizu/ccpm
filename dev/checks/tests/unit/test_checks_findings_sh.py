from __future__ import annotations

import subprocess
from pathlib import Path

import pytest

REPOSITORY = Path(__file__).resolve().parents[4]


@pytest.mark.parametrize(
    ("kind", "warning"),
    [
        ("design", "Don't change code only to clear a finding."),
        ("tests", "Don't add a test only to clear a finding."),
    ],
)
def test_a_failed_check_warns_against_clearing_its_finding_for_its_own_sake(
    kind: str, warning: str
) -> None:
    """Given a check that fails with a finding, run by someone who may not know what it's for
    When held runs it
    Then it gives the finding, ends with the warning, and keeps the check's exit code."""
    done = subprocess.run(
        ["sh", "-c", f". dev/checks/scripts/findings.sh; held {kind} sh -c 'echo found; exit 3'"],
        cwd=REPOSITORY,
        check=False,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert done.returncode == 3
    assert "found\n" in done.stdout
    assert done.stdout.rstrip().endswith(warning)
