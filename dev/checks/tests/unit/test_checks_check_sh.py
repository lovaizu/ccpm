from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import pytest
from checks_doubles import (
    RECORDING,
    REPOSITORY,
    copy_from_repository,
    isolated_git_env,
    make_repository,
    run,
    write_program,
)

TYPESCRIPT_TOOLS = "dev/checks/typescript/node_modules/.bin"
EXCLUDED = ["plugins/*/dist/**", "plugins/*/packages/**", "dev/spot/file-routes.d.ts"]


class Worktree:
    def __init__(self, root: Path) -> None:
        self.root = root / "worktree"
        self.tools = root / "tools"
        self.log = root / "ran"
        copy_from_repository(
            [
                "dev/checks/check.sh",
                "dev/checks/scripts/findings.sh",
                "dev/checks/scripts/scratch.sh",
            ],
            self.root,
        )
        for name in ["ruff", "pylint", "vulture", "complexipy", "pyrefly", "bun", "claude"]:
            write_program(self.tools / name)
        write_program(
            self.tools / "python3",
            f'#!/bin/sh\n[ "$1" != -c ] || exec "{sys.executable}" "$@"\n'
            'echo "python3 $*" >> "$DOUBLES_RAN"\n',
        )
        for name in ["tsgolint", "oxfmt", "knip", "jscpd"]:
            write_program(self.root / TYPESCRIPT_TOOLS / name)
        write_program(
            self.root / TYPESCRIPT_TOOLS / "oxlint",
            RECORDING + 'echo "tsgolint at $OXLINT_TSGOLINT_PATH" >> "$DOUBLES_RAN"\n',
        )
        write_program(self.root / "dev/checks/mermaid/mermaid.sh")
        (self.root / "plugins/one/.claude-plugin").mkdir(parents=True)
        (self.root / "plugins/one/.claude-plugin/plugin.json").write_text("{}")
        (self.root / "one.py").write_text("")

    def check(self) -> subprocess.CompletedProcess[str]:
        make_repository(self.root)
        env = isolated_git_env()
        env["PATH"] = f"{self.tools}{os.pathsep}/usr/bin{os.pathsep}/bin"
        env["DOUBLES_RAN"] = str(self.log)
        return run(["sh", "dev/checks/check.sh"], self.root, env)

    def calls_of(self, tool: str) -> list[str]:
        lines = self.log.read_text().splitlines() if self.log.exists() else []
        return [line for line in lines if line.split()[0] == tool]


@pytest.fixture
def worktree(tmp_path: Path) -> Worktree:
    return Worktree(tmp_path)


@pytest.mark.parametrize("tool", ["pylint", "complexipy"])
def test_a_link_to_a_python_file_is_not_read_as_a_file_of_its_own(
    worktree: Worktree, tool: str
) -> None:
    """Given a link to a Python file, which is the file it points to
    When check.sh runs
    Then the check reads the file once."""
    (worktree.root / "link.py").symlink_to("one.py")
    assert worktree.check().returncode == 0
    [call] = worktree.calls_of(tool)
    assert "one.py" in call.split()
    assert "link.py" not in call.split()


def test_one_run_looks_for_copies_and_cycles_in_every_file_at_once(worktree: Worktree) -> None:
    """Given two Python files, as a copy or an import cycle can lie in any two
    When check.sh runs
    Then one run of pylint reads both."""
    (worktree.root / "two.py").write_text("")
    assert worktree.check().returncode == 0
    [call] = worktree.calls_of("pylint")
    assert call.split()[-2:] == ["one.py", "two.py"]


@pytest.mark.parametrize(
    "tool",
    [
        pytest.param("vulture", id="code that nothing uses still asks to be read and kept"),
        pytest.param("complexipy", id="nesting past one reading is more than one thing"),
        pytest.param("pyrefly", id="a type that fits no call is a fault that no test may reach"),
        pytest.param("pylint", id="a copy gets a fix in one place, a cycle cannot change apart"),
    ],
)
def test_a_finding_of_design_stops_it(worktree: Worktree, tool: str) -> None:
    """Given a check of design that finds a fault
    When check.sh runs
    Then it exits nonzero and tells the mender to change the design."""
    if tool == "pyrefly":
        write_program(worktree.root / "plugins/one/one.py", "")
    write_program(worktree.tools / tool, "#!/bin/sh\nexit 1\n")
    result = worktree.check()
    assert result.returncode != 0
    assert "Change the design" in result.stdout


def test_the_type_checker_finds_each_import_where_the_plugins_tests_find_it(
    worktree: Worktree,
) -> None:
    """Given a plugin whose conftest adds a folder of imports
    When check.sh runs
    Then the type checker searches that folder."""
    (worktree.root / "plugins/one/code.py").write_text("")
    (worktree.root / "dev/one/tests").mkdir(parents=True)
    (worktree.root / "dev/one/tests/conftest.py").write_text(
        "import sys\nsys.path.insert(0, '/imported/from')\n"
    )
    assert worktree.check().returncode == 0
    assert any("--search-path /imported/from " in line for line in worktree.calls_of("pyrefly"))


@pytest.mark.parametrize("tool", ["oxlint", "tsgolint", "oxfmt", "knip", "jscpd"])
def test_a_lone_missing_typescript_tool_stops_it(worktree: Worktree, tool: str) -> None:
    """Given a checkout installed before a tool joined package.json, which lacks that tool alone
    When check.sh runs
    Then it exits nonzero, names the tool, and lints nothing."""
    (worktree.root / TYPESCRIPT_TOOLS / tool).unlink()
    result = worktree.check()
    assert result.returncode == 1
    assert f"{TYPESCRIPT_TOOLS}/{tool} is missing" in result.stderr
    assert worktree.calls_of("oxlint") == []


def test_no_check_of_typescript_reads_what_a_tool_writes(worktree: Worktree) -> None:
    """Given the page, packages, and route types that a build writes, and Oxlint and oxfmt, which
    read a pattern of their settings only inside the settings' folder
    When check.sh runs
    Then each takes the exclusions on its command line."""
    assert worktree.check().returncode == 0
    [oxlint] = worktree.calls_of("oxlint")
    [oxfmt] = worktree.calls_of("oxfmt")
    for pattern in EXCLUDED:
        assert f"--ignore-pattern {pattern}" in oxlint
        assert f"!{pattern}" in oxfmt


def test_oxlint_is_told_where_its_type_aware_linter_lies(worktree: Worktree) -> None:
    """Given Oxlint, which looks for tsgolint only in node_modules/.bin of the folder it runs in
    When check.sh runs it from the top of the repository
    Then it is told where tsgolint lies."""
    assert worktree.check().returncode == 0
    assert worktree.calls_of("tsgolint") == [f"tsgolint at {TYPESCRIPT_TOOLS}/tsgolint"]


def test_a_mermaid_diagram_that_github_cannot_draw_stops_it(worktree: Worktree) -> None:
    """Given a diagram that GitHub would show as an error, unseen until someone opens the page
    When check.sh runs
    Then it exits nonzero and names where the diagram lies."""
    mermaid = "dev/checks/mermaid"
    copy_from_repository([f"{mermaid}/mermaid.sh", f"{mermaid}/mermaid.mjs"], worktree.root)
    (worktree.root / mermaid / "node_modules").symlink_to(REPOSITORY / mermaid / "node_modules")
    node = run(["node", "-p", "process.execPath"], REPOSITORY).stdout.strip()
    (worktree.tools / "node").symlink_to(node)
    (worktree.root / "page.md").write_text("```mermaid\nflowchart LR\n  a -->\n```\n")
    result = worktree.check()
    assert result.returncode != 0
    assert "page.md:1:" in result.stderr


def test_each_manifest_is_validated_strictly(worktree: Worktree) -> None:
    """Given a plugin, whose malformed manifest would fail every user at install
    When check.sh runs
    Then its manifest and the marketplace's are validated strictly."""
    assert worktree.check().returncode == 0
    assert worktree.calls_of("claude") == [
        "claude plugin validate plugins/one --strict",
        "claude plugin validate . --strict",
    ]
