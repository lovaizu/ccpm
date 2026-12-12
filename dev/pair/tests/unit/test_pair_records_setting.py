"""The unit cases of how records keeps the private repository's name that the user gave at
/pair:up, where Claude Code gives it to pair from the next start."""

from __future__ import annotations

import json
import os
from typing import Any

from private_bench import REPOSITORY, records
from records.command import Outside


def _computer(folder: str, data: str) -> tuple[Outside, str]:
    """A computer whose Claude Code gives pair the data folder `data` under its own folder, and
    keeps its settings in the folder that its HOME holds. Gives the computer and its settings."""
    claude = os.path.join(folder, "home", ".claude")
    os.makedirs(claude)
    environ = {
        "HOME": os.path.dirname(claude),
        "CLAUDE_PLUGIN_DATA": os.path.join(claude, "plugins", "data", data),
    }
    return Outside(environ, "desktop.local", "https://github.com"), os.path.join(
        claude, "settings.json"
    )


def _write(path: str, settings: dict[str, Any]) -> None:
    with open(path, "w", encoding="utf-8") as file:
        json.dump(settings, file)


def _read(path: str) -> Any:
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def test_the_name_lands_in_the_marketplace_entry_with_all_else_kept(tmp_path: Any):
    """Given pair from the marketplace ccpm, and Claude Code's settings that hold other settings,
    another plugin's, and an older name among pair's options
    When records runs `repository name lovaizu/double`
    Then the settings hold lovaizu/double as pair@ccpm's repository, with all else as it was"""
    desktop, settings = _computer(str(tmp_path), "pair-ccpm")
    _write(
        settings,
        {
            "model": "opus",
            "pluginConfigs": {
                "rn@ccpm": {"options": {"language": "ja"}},
                "pair@ccpm": {"options": {"repository": "lovaizu/old", "other": 1}},
            },
        },
    )
    assert records(desktop, "repository", "name", REPOSITORY) == (
        0,
        f"named: {REPOSITORY} as pair@ccpm's repository in {settings}\n",
        "",
    )
    assert _read(settings) == {
        "model": "opus",
        "pluginConfigs": {
            "rn@ccpm": {"options": {"language": "ja"}},
            "pair@ccpm": {"options": {"repository": REPOSITORY, "other": 1}},
        },
    }


def test_under_plugin_dir_the_name_lands_in_a_new_settings_file_as_pair_inline(
    tmp_path: Any,
):
    """Given pair loaded by --plugin-dir, whose data folder is pair-inline, and no settings of
    Claude Code's yet
    When records runs `repository name lovaizu/double`
    Then the settings hold lovaizu/double as pair@inline's repository alone"""
    desktop, settings = _computer(str(tmp_path), "pair-inline")
    assert records(desktop, "repository", "name", REPOSITORY)[0] == 0
    assert _read(settings) == {
        "pluginConfigs": {"pair@inline": {"options": {"repository": REPOSITORY}}}
    }


def test_a_name_without_its_owner_exits_1_and_leaves_the_settings(tmp_path: Any):
    """Given Claude Code's settings
    When records runs `repository name double`
    Then it exits 1 saying the form, and the settings stay as they were"""
    desktop, settings = _computer(str(tmp_path), "pair-ccpm")
    _write(settings, {"model": "opus"})
    without_owner = (
        "records: 'double' isn't a repository of GitHub's, as <owner>/<name>, such as"
        " lovaizu/double: ask the user for its owner too.\n"
    )
    assert records(desktop, "repository", "name", "double") == (1, "", without_owner)
    assert _read(settings) == {"model": "opus"}
