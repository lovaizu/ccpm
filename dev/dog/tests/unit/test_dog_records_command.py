"""The unit cases of what records takes from outside before it acts: its arguments and dog's data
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
        pytest.param(["knowledge", "keep", "values"], id="the knowledge with a name"),
        pytest.param(["piece", "take", "lovaizu/shop"], id="a piece without its branch"),
        pytest.param(
            ["piece", "run", "lovaizu/shop", "12-invoice-csv"], id="a turn, which dog keeps none of"
        ),
        pytest.param(["session", "name"], id="dog's session without its name"),
    ],
)
def test_arguments_of_another_form_exit_2_with_the_usage(
    github: str, tmp_path: Any, argv: list[str]
):
    """Given no subcommand, one that records hasn't, such as pair's turn of a piece, or one with
    more or fewer arguments than it takes
    When records runs with it
    Then it exits 2 with the usage on stderr"""
    assert records(computer(github, str(tmp_path), "desktop"), *argv) == (2, "", USAGE)


def test_without_a_data_folder_exits_1_saying_to_run_it_with_one(github: str, tmp_path: Any):
    """Given no data folder
    When records runs `repository sync`
    Then it exits 1 saying to run it with dog's data folder"""
    desktop = computer(github, str(tmp_path), "desktop")
    without = desktop._replace(environ={**desktop.environ, "CLAUDE_PLUGIN_DATA": ""})
    said = (
        "records: CLAUDE_PLUGIN_DATA isn't set: run records with dog's data folder in it, as"
        " dog's skill gives it.\n"
    )
    assert records(without, "repository", "sync") == (1, "", said)
