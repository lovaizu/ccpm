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
    # The names that tests.sh takes are the folders dev/<name>/tests that the repository holds.
    for name in NAMES:
        (tmp_path / "dev" / name / "tests").mkdir(parents=True, exist_ok=True)
    playwright = tmp_path / "dev/spot/node_modules/.bin/playwright"
    playwright.parent.mkdir(parents=True)
    playwright.write_text(DOUBLE)
    playwright.chmod(0o755)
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


@NOT_BUILT
def test_the_names_that_it_takes_are_the_folders_that_the_repository_holds(
    tests_sh, tmp_path: Path
) -> None:
    """Given a folder dev/newcomer/tests that the repository holds, so that a plugin joined
    When tests.sh takes the name newcomer
    Then it runs that folder's pytest, with no edit to tests.sh."""
    (tmp_path / "dev/newcomer/tests").mkdir(parents=True)
    result = tests_sh("newcomer")
    assert result.code == 0
    assert "dev/newcomer/tests" in result.ran


@NOT_BUILT
def test_no_name_runs_every_plugin_and_the_checks(tests_sh) -> None:
    """Given no name
    When tests.sh runs
    Then it runs the pytest of every folder dev/<name>/tests, the checks' included, each Python
    plugin's coverage report, and spot's bun tests and E2E test."""
    result = tests_sh()
    assert result.code == 0
    for name in NAMES:
        assert f"dev/{name}/tests" in result.ran
    for name in ["overnight", "pair", "rn"]:
        assert f"--include=plugins/{name}/*" in result.ran
    assert "bun" in result.ran
    assert "playwright" in result.ran


@NOT_BUILT
def test_one_python_plugin_runs_only_its_folder_and_its_coverage_report(tests_sh) -> None:
    """Given the name of one Python plugin
    When tests.sh takes it
    Then pytest runs that plugin's folder alone, only its coverage is reported, and neither bun nor
    the E2E test runs."""
    result = tests_sh("rn")
    assert result.code == 0
    assert "dev/rn/tests" in result.ran
    for other in ["checks", "overnight", "pair", "spot"]:
        assert f"dev/{other}/tests" not in result.ran
    assert "--include=plugins/rn/*" in result.ran
    assert "--include=plugins/pair/*" not in result.ran
    assert "bun" not in result.ran
    assert "playwright" not in result.ran


@NOT_BUILT
def test_two_plugins_run_in_one_pytest(tests_sh) -> None:
    """Given the names of two plugins
    When tests.sh takes them
    Then one pytest runs both folders, and each plugin's coverage is reported."""
    result = tests_sh("rn", "pair")
    assert result.code == 0
    runs = [line for line in result.ran.splitlines() if "-m pytest" in line]
    assert len(runs) == 1
    assert "dev/rn/tests" in runs[0]
    assert "dev/pair/tests" in runs[0]
    assert "--include=plugins/rn/*" in result.ran
    assert "--include=plugins/pair/*" in result.ran


@NOT_BUILT
def test_spot_alone_runs_bun_and_the_e2e_test_and_no_pytest(tests_sh) -> None:
    """Given the name spot, whose tests are bun's and Playwright's
    When tests.sh takes it
    Then bun and the E2E test run, and neither pytest nor a coverage report does."""
    result = tests_sh("spot")
    assert result.code == 0
    assert "bun" in result.ran
    assert "playwright" in result.ran
    assert "pytest" not in result.ran
    assert "coverage" not in result.ran
