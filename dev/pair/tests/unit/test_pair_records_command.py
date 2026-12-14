"""The unit cases of what records takes from outside before it acts: its arguments and pair's data
folder."""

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
        pytest.param(["lesson", "keep"], id="a lesson without its name"),
        pytest.param(["lesson", "remove"], id="a removal without the lesson's name"),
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


def test_without_a_data_folder_exits_1_saying_to_run_it_with_one(github: str, tmp_path: Any):
    """Given no data folder
    When records runs `repository sync`
    Then it exits 1 saying to run it with pair's data folder"""
    desktop = computer(github, str(tmp_path), "desktop")
    without = desktop._replace(environ={**desktop.environ, "CLAUDE_PLUGIN_DATA": ""})
    said = (
        "records: CLAUDE_PLUGIN_DATA isn't set: run records with pair's data folder in it, as"
        " pair's skill gives it.\n"
    )
    assert records(without, "repository", "sync") == (1, "", said)
