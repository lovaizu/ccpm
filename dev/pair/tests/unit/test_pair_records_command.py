"""The unit cases of what records takes from outside before it acts: its arguments and the settings
that Claude Code gives it."""

from __future__ import annotations

from typing import Any

import pytest
from private_bench import computer, records
from records.command import USAGE


@pytest.mark.parametrize(
    "argv",
    [
        pytest.param([], id="no subcommand"),
        pytest.param(["repository", "clone"], id="a subcommand that records hasn't"),
        pytest.param(["repository", "name"], id="a name without the repository"),
        pytest.param(["lesson", "keep"], id="a lesson without its name"),
        pytest.param(["piece", "take", "lovaizu/shop"], id="a piece without its branch"),
        pytest.param(
            ["piece", "wait", "lovaizu/shop", "12-invoice-csv", "done"],
            id="a wait neither pushed nor unpushed",
        ),
    ],
)
def test_arguments_of_another_form_exit_2_with_the_usage(
    github: str, tmp_path: Any, argv: list[str]
):
    """Given no subcommand, one that records hasn't, one without all its arguments, or a wait
    that says neither pushed nor unpushed
    When records runs with it
    Then it exits 2 with the usage on stderr"""
    assert records(computer(github, str(tmp_path), "desktop"), *argv) == (2, "", USAGE)


@pytest.mark.parametrize(
    ("setting", "value", "wrong"),
    [
        pytest.param(
            "CLAUDE_PLUGIN_DATA",
            "",
            "CLAUDE_PLUGIN_DATA isn't set: run records with pair's data folder in it, as pair's"
            " skill gives it.",
            id="no data folder",
        ),
        pytest.param(
            "CLAUDE_PLUGIN_OPTION_REPOSITORY",
            "",
            "CLAUDE_PLUGIN_OPTION_REPOSITORY isn't set: ask the user for their private"
            " repository, keep it by records repository name, and run records with it, as pair's"
            " skill gives it.",
            id="no private repository",
        ),
        pytest.param(
            "CLAUDE_PLUGIN_OPTION_REPOSITORY",
            "double",
            "CLAUDE_PLUGIN_OPTION_REPOSITORY is 'double', not a repository of GitHub's as"
            " <owner>/<name>: ask the user for it with its owner, and keep it by records"
            " repository name.",
            id="a private repository without its owner",
        ),
    ],
)
def test_a_setting_missing_or_out_of_form_exits_1_saying_how_to_set_it(
    github: str, tmp_path: Any, setting: str, value: str, wrong: str
):
    """Given no data folder, no private repository, or one named without its owner
    When records runs `repository sync`
    Then it exits 1 saying how to set it"""
    desktop = computer(github, str(tmp_path), "desktop")
    unset = desktop._replace(environ={**desktop.environ, setting: value})
    assert records(unset, "repository", "sync") == (1, "", f"records: {wrong}\n")
