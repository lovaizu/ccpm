"""The cases of the names that dev/checks/tests.sh takes, which end it before any test runs or
run one suite that a double stands in for. The cases that run the real suites take minutes, so CI's
run of each push and the nightly run check them, as dev/README.md says."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

import pytest

# TODO(rn@ccpm): task 002 of #276 builds the argument handling of dev/checks/tests.sh that these
# cases ask for, and removes this mark. Until then each case fails as expected, so a push and CI
# pass, and strict makes the case that passes once tests.sh meets it fail the run until the mark is
# gone. Each case carries it by decorator, so that vulture sees it read.
NOT_BUILT = pytest.mark.xfail(strict=True, reason="tests.sh takes no names until task 002")

REPOSITORY = Path(__file__).resolve().parents[4]
NAMES = ["checks", "overnight", "pair", "rn", "spot"]

# Each tool that runs a test records its name here instead, so that a case sees whether any test
# would have run without running one.
DOUBLE = '#!/bin/sh\necho "$(basename "$0") $*" >> "$TESTS_SH_RAN"\n'


class Run:
    def __init__(self, code: int, said: str, ran: str) -> None:
        self.code = code
        self.said = said
        self.ran = ran


@pytest.fixture
def tests_sh(tmp_path: Path):
    """tests.sh in a copy of the checks' folder, with doubles for the tools that run tests."""
    checks = tmp_path / "dev" / "checks"
    checks.mkdir(parents=True)
    shutil.copy(REPOSITORY / "dev/checks/tests.sh", checks)
    shutil.copytree(REPOSITORY / "dev/checks/scripts", checks / "scripts")
    tools = tmp_path / "tools"
    tools.mkdir()
    for tool in ["coverage", "bun", "pytest"]:
        (tools / tool).write_text(DOUBLE)
        (tools / tool).chmod(0o755)
    ran = tmp_path / "ran"

    def run(*names: str) -> Run:
        env = dict(os.environ, PATH=f"{tools}{os.pathsep}{os.environ['PATH']}")
        env["TESTS_SH_RAN"] = str(ran)
        done = subprocess.run(
            ["sh", "dev/checks/tests.sh", *names],
            cwd=tmp_path,
            env=env,
            check=False,
            capture_output=True,
            text=True,
            timeout=60,
        )
        return Run(
            done.returncode,
            done.stdout + done.stderr,
            ran.read_text() if ran.exists() else "",
        )

    return run


@NOT_BUILT
def test_a_name_that_is_no_plugin_stops_it_before_any_test_runs(tests_sh) -> None:
    """Given a name that is no plugin
    When tests.sh takes it
    Then it exits nonzero, names that name, and runs no test."""
    result = tests_sh("pairs")
    assert result.code != 0
    assert "pairs" in result.said
    assert result.ran == ""


@NOT_BUILT
def test_one_name_that_is_no_plugin_among_plugins_stops_the_whole_run(tests_sh) -> None:
    """Given the name of a plugin and then a name that is no plugin
    When tests.sh takes them
    Then it exits nonzero, names the one that is no plugin, and runs no test, not even the
    plugin's."""
    result = tests_sh("rn", "pairs")
    assert result.code != 0
    assert "pairs" in result.said
    assert result.ran == ""


@NOT_BUILT
def test_an_empty_name_stops_it_and_does_not_run_every_plugin(tests_sh) -> None:
    """Given one empty name, as an empty list of plugins joined into a word would leave
    When tests.sh takes it
    Then it exits nonzero and runs no test."""
    result = tests_sh("")
    assert result.code != 0
    assert result.ran == ""


@NOT_BUILT
def test_the_message_for_a_name_that_is_no_plugin_lists_each_plugin(tests_sh) -> None:
    """Given a name that is no plugin
    When tests.sh takes it
    Then its message lists each name that it takes, so that whoever reads it mends the name."""
    result = tests_sh("pairs")
    for name in NAMES:
        assert name in result.said


@NOT_BUILT
def test_the_name_checks_runs_only_the_pytest_of_the_checks(tests_sh) -> None:
    """Given the name checks, whose tests belong to no plugin
    When tests.sh takes it
    Then pytest runs dev/checks/tests, and neither bun nor a coverage report runs."""
    result = tests_sh("checks")
    assert result.code == 0
    assert "pytest" in result.ran
    assert "dev/checks/tests" in result.ran
    assert "bun" not in result.ran
    assert "report" not in result.ran
