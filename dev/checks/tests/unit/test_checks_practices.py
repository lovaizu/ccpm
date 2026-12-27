from __future__ import annotations

import sys
from pathlib import Path

from checks_doubles import REPOSITORY, run


def test_a_best_practice_outside_its_form_is_refused(tmp_path: Path) -> None:
    """Given a best practice outside its schema's form, by which every role reads it, and no run of
    rn, which leaves that check to ccpm's own tooling
    When practices.py takes it
    Then it exits nonzero and names the file."""
    practice = tmp_path / "best-practice.json"
    practice.write_text("{}")
    script = str(REPOSITORY / "dev/checks/scripts/practices.py")
    result = run([sys.executable, script, str(practice)])
    assert result.returncode == 1
    assert str(practice) in result.stderr
