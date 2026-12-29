from __future__ import annotations

import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

REPOSITORY = Path(__file__).resolve().parents[4]
NAMES = ["checks", "dog", "overnight", "rn", "spot"]

RECORDS_ITS_CALL_INSTEAD_OF_RUNNING = '#!/bin/sh\necho "$(basename "$0") $*" >> "$TESTS_SH_RAN"\n'


class Run:
    def __init__(self, code: int, said: str, ran: str) -> None:
        self.code = code
        self.said = said
        self.ran = ran

    def calls_with_the_records_folder_masked(self) -> list[str]:
        return [re.sub(r"(report\.ts) .+", r"\1 RECORDS", line) for line in self.ran.splitlines()]

    def pytest_folders(self) -> list[str]:
        return [line.split()[-1] for line in self.ran.splitlines() if " -m pytest " in line]

    def reported_plugins(self) -> list[str]:
        return re.findall(r"--include=plugins/(.+)/\*", self.ran)


@pytest.fixture
def tests_sh(tmp_path: Path):
    checks = tmp_path / "dev" / "checks"
    checks.mkdir(parents=True)
    shutil.copy(REPOSITORY / "dev/checks/tests.sh", checks)
    shutil.copytree(REPOSITORY / "dev/checks/scripts", checks / "scripts")
    for name in NAMES:
        (tmp_path / "dev" / name / "tests").mkdir(parents=True, exist_ok=True)
    playwright = tmp_path / "dev/spot/node_modules/.bin/playwright"
    playwright.parent.mkdir(parents=True)
    playwright.write_text(RECORDS_ITS_CALL_INSTEAD_OF_RUNNING)
    playwright.chmod(0o755)
    tools = tmp_path / "tools"
    tools.mkdir()
    for tool in ["coverage", "bun", "pytest"]:
        (tools / tool).write_text(RECORDS_ITS_CALL_INSTEAD_OF_RUNNING)
        (tools / tool).chmod(0o755)
    ran = tmp_path / "ran"

    def run(*names: str, **settings: str) -> Run:
        env = dict(os.environ, PATH=f"{tools}{os.pathsep}{os.environ['PATH']}", **settings)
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


def test_a_name_that_is_no_plugin_stops_it_before_any_test_runs(tests_sh) -> None:
    """Given a name that is no plugin
    When tests.sh takes it
    Then it exits nonzero, names that name, and runs no test."""
    result = tests_sh("dogs")
    assert result.code != 0
    assert "dogs" in result.said
    assert result.ran == ""


def test_one_name_that_is_no_plugin_among_plugins_stops_the_whole_run(tests_sh) -> None:
    """Given the name of a plugin and then a name that is no plugin
    When tests.sh takes them
    Then it exits nonzero, names the one that is no plugin, and runs no test."""
    result = tests_sh("rn", "dogs")
    assert result.code != 0
    assert "dogs" in result.said
    assert result.ran == ""


def test_an_empty_name_stops_it_and_does_not_run_every_plugin(tests_sh) -> None:
    """Given one empty name, as an empty list of plugins joined into a word would leave
    When tests.sh takes it
    Then it exits nonzero and runs no test."""
    result = tests_sh("")
    assert result.code != 0
    assert result.ran == ""


def test_the_message_for_a_name_that_is_no_plugin_lists_each_plugin(tests_sh) -> None:
    """Given a name that is no plugin
    When tests.sh takes it
    Then its message lists each name that it takes."""
    result = tests_sh("dgo")
    for name in NAMES:
        assert name in result.said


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


def test_the_names_that_it_takes_are_the_folders_that_the_repository_holds(
    tests_sh, tmp_path: Path
) -> None:
    """Given a folder dev/newcomer/tests that the repository holds
    When tests.sh takes the name newcomer
    Then it runs that folder's pytest, with no edit to tests.sh."""
    (tmp_path / "dev/newcomer/tests").mkdir(parents=True)
    result = tests_sh("newcomer")
    assert result.code == 0
    assert "dev/newcomer/tests" in result.ran


def test_no_name_runs_every_plugin_and_the_checks(tests_sh) -> None:
    """Given no name
    When tests.sh runs
    Then it runs every dev/<name>/tests, each Python coverage report, and spot's bun and E2E."""
    result = tests_sh()
    assert result.code == 0
    for name in NAMES:
        assert f"dev/{name}/tests" in result.ran
    for name in ["dog", "overnight", "rn"]:
        assert f"--include=plugins/{name}/*" in result.ran
    assert "bun" in result.ran
    assert "playwright" in result.ran


def test_one_python_plugin_runs_only_its_folder_and_its_coverage_report(tests_sh) -> None:
    """Given the name of one Python plugin
    When tests.sh takes it
    Then pytest runs that folder alone, only its coverage is reported, and no bun or E2E runs."""
    result = tests_sh("rn")
    assert result.code == 0
    assert "dev/rn/tests" in result.ran
    for other in ["checks", "dog", "overnight", "spot"]:
        assert f"dev/{other}/tests" not in result.ran
    assert "--include=plugins/rn/*" in result.ran
    assert "--include=plugins/dog/*" not in result.ran
    assert "bun" not in result.ran
    assert "playwright" not in result.ran


def test_two_plugins_run_one_pytest_each_and_are_held_to_the_coverage_bar_apart(tests_sh) -> None:
    """Given the names of two plugins, whose tests may import modules of one name, as conftest
    When tests.sh takes them
    Then each folder has its own pytest, their data is combined once, and each is reported alone,
    so that a plugin's tests alone pass the bar."""
    result = tests_sh("rn", "dog")
    assert result.code == 0
    runs = [line for line in result.ran.splitlines() if "-m pytest" in line]
    assert len(runs) == 2
    assert "dev/rn/tests" in runs[0]
    assert "dev/dog/tests" not in runs[0]
    assert "dev/dog/tests" in runs[1]
    assert len([line for line in result.ran.splitlines() if " combine " in line]) == 1
    assert result.reported_plugins() == ["rn", "dog"]


def test_spot_alone_runs_bun_and_the_e2e_test_and_no_pytest(tests_sh) -> None:
    """Given the name spot, whose tests are bun's and Playwright's
    When tests.sh takes it
    Then bun and the E2E test run, and neither pytest nor a coverage report does."""
    result = tests_sh("spot")
    assert result.code == 0
    assert "bun" in result.ran
    assert "playwright" in result.ran
    assert "pytest" not in result.ran
    assert not [line for line in result.ran.splitlines() if line.startswith("coverage ")]


UNIT_TESTS = [
    "bun run --cwd dev/spot --silent test",
    "bun dev/spot/tests/coverage/report.ts RECORDS",
]
E2E_TESTS = ["playwright test -c dev/spot/tests/e2e", "bun dev/spot/tests/e2e/report.ts RECORDS"]


def test_only_bun_runs_the_unit_tests_of_spot_without_its_e2e_tests(tests_sh) -> None:
    """Given spot and --only bun
    When tests.sh takes them
    Then the unit tests and their report run, and Playwright doesn't."""
    result = tests_sh("--only", "bun", "spot")
    assert result.code == 0
    assert result.calls_with_the_records_folder_masked() == UNIT_TESTS


def test_only_playwright_runs_the_e2e_tests_of_spot_without_its_unit_tests(tests_sh) -> None:
    """Given spot and --only playwright
    When tests.sh takes them
    Then the E2E tests and their report run, and the unit tests don't."""
    result = tests_sh("--only", "playwright", "spot")
    assert result.code == 0
    assert result.calls_with_the_records_folder_masked() == E2E_TESTS


def test_only_pytest_leaves_out_the_tests_of_spot_named_beside_a_python_plugin(tests_sh) -> None:
    """Given a Python plugin, spot, and --only pytest
    When tests.sh takes them
    Then only the Python plugin's tests and coverage run."""
    result = tests_sh("--only", "pytest", "rn", "spot")
    assert result.code == 0
    assert result.pytest_folders() == ["dev/rn/tests"]
    assert result.reported_plugins() == ["rn"]
    assert {call.split()[0] for call in result.calls_with_the_records_folder_masked()} == {
        "coverage"
    }


def test_only_pytest_with_no_name_runs_every_python_plugin_and_the_checks(tests_sh) -> None:
    """Given no name and --only pytest
    When tests.sh takes it
    Then each Python plugin's tests and those of the checks run, and none of spot's."""
    result = tests_sh("--only", "pytest")
    assert result.code == 0
    assert result.pytest_folders() == [
        "dev/checks/tests",
        "dev/dog/tests",
        "dev/overnight/tests",
        "dev/rn/tests",
    ]
    assert result.reported_plugins() == ["dog", "overnight", "rn"]
    assert {call.split()[0] for call in result.calls_with_the_records_folder_masked()} == {
        "coverage"
    }


def test_a_runner_that_no_named_plugin_has_tests_of_passes_and_says_so(tests_sh) -> None:
    """Given only a Python plugin and --only bun, as a caller that gives every step the same names
    does
    When tests.sh takes them
    Then no test runs, and it says so and passes."""
    result = tests_sh("--only", "bun", "rn")
    assert result.code == 0
    assert "rn" in result.said
    assert "bun" in result.said
    assert result.calls_with_the_records_folder_masked() == []


@pytest.mark.parametrize(
    "arguments",
    [
        pytest.param(["--only", "jest", "spot"], id="a runner that isn't valid"),
        pytest.param(["--only"], id="no runner after --only"),
    ],
)
def test_only_without_a_valid_runner_stops_it_and_lists_the_runners(
    tests_sh, arguments: list[str]
) -> None:
    """Given a runner that isn't valid, or --only with none after it
    When tests.sh takes it
    Then it exits nonzero, lists the runners, and runs no test."""
    result = tests_sh(*arguments)
    assert result.code != 0
    for runner in ["pytest", "bun", "playwright"]:
        assert runner in result.said
    assert result.calls_with_the_records_folder_masked() == []


def test_a_failed_e2e_run_still_reaches_the_report_that_judges_it(tests_sh, tmp_path: Path) -> None:
    """Given an E2E run that fails
    When tests.sh takes spot and --only playwright
    Then the report runs after it, and tests.sh ends as the report does."""
    playwright = tmp_path / "dev/spot/node_modules/.bin/playwright"
    playwright.write_text(RECORDS_ITS_CALL_INSTEAD_OF_RUNNING + "exit 1\n")
    result = tests_sh("--only", "playwright", "spot")
    assert result.code == 0
    assert result.calls_with_the_records_folder_masked() == E2E_TESTS


def test_the_e2e_records_go_to_the_folder_that_the_caller_names(tests_sh, tmp_path: Path) -> None:
    """Given a caller such as CI, which keeps the records of a failed run, and so names their folder
    When tests.sh takes spot and --only playwright
    Then the report reads the records from that folder."""
    records = str(tmp_path / "records")
    result = tests_sh("--only", "playwright", "spot", SPOT_E2E_RECORDS=records)
    assert result.ran.splitlines()[-1] == f"bun dev/spot/tests/e2e/report.ts {records}"
