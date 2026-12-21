"""The unit cases of how records keeps the names that dog keeps for a computer alone: the private
repository's, which the user gave dog there, so that the next /dog:up there goes on without asking,
and dog's session's, by which each piece's session asks it for a review."""

from __future__ import annotations

import os
from typing import Any

from private_bench import REPOSITORY, records
from records.command import Outside

ASK = (
    "records: the user names their private repository on each computer where dog runs: ask them"
    " for it, as <owner>/<name>, and keep their answer by records repository name <owner>/<name>.\n"
)


def _first_start(folder: str) -> Outside:
    """A computer where dog runs for the first time."""
    data = os.path.join(folder, "data", "dog-ccpm")
    return Outside({"CLAUDE_PLUGIN_DATA": data}, "desktop.local", "https://github.com")


def test_before_the_user_named_one_the_name_prints_nothing(tmp_path: Any):
    """Given a computer where dog runs for the first time
    When records runs `repository name`
    Then it exits 0 printing nothing"""
    assert records(_first_start(str(tmp_path)), "repository", "name") == (0, "", "")


def test_the_name_kept_prints_at_the_next_start(tmp_path: Any):
    """Given a computer where dog runs for the first time
    When records runs `repository name lovaizu/double`, then `repository name`
    Then the first exits 0 saying the name is kept, and the second prints it"""
    desktop = _first_start(str(tmp_path))
    assert records(desktop, "repository", "name", REPOSITORY) == (
        0,
        f"named: {REPOSITORY} as the private repository on this computer\n",
        "",
    )
    assert records(desktop, "repository", "name") == (0, REPOSITORY + "\n", "")


def test_a_new_name_takes_the_place_of_the_one_kept(tmp_path: Any):
    """Given a computer where the user named lovaizu/double
    When records runs `repository name lovaizu/notes`
    Then `repository name` prints lovaizu/notes"""
    desktop = _first_start(str(tmp_path))
    records(desktop, "repository", "name", REPOSITORY)
    records(desktop, "repository", "name", "lovaizu/notes")
    assert records(desktop, "repository", "name") == (0, "lovaizu/notes\n", "")


def test_a_name_without_its_owner_exits_1_and_keeps_the_name_before(tmp_path: Any):
    """Given a computer where the user named lovaizu/double
    When records runs `repository name double`
    Then it exits 1 saying the form, and `repository name` still prints lovaizu/double"""
    desktop = _first_start(str(tmp_path))
    records(desktop, "repository", "name", REPOSITORY)
    without_owner = (
        "records: 'double' isn't a repository of GitHub's, as <owner>/<name>, such as"
        " lovaizu/double: ask the user for its owner too.\n"
    )
    assert records(desktop, "repository", "name", "double") == (1, "", without_owner)
    assert records(desktop, "repository", "name") == (0, REPOSITORY + "\n", "")


def test_before_the_user_named_one_sync_exits_1_saying_to_ask_them(tmp_path: Any):
    """Given a computer where dog runs for the first time
    When records runs `repository sync`
    Then it exits 1 saying to ask the user for the name and keep it"""
    assert records(_first_start(str(tmp_path)), "repository", "sync") == (1, "", ASK)


def test_session_name_keeps_the_name_of_dog_s_session(tmp_path: Any):
    """Given a computer where dog starts
    When records runs `session name` with the name of dog's session
    Then it exits 0 saying that the name is kept"""
    assert records(_first_start(str(tmp_path)), "session", "name", "dog on desktop") == (
        0,
        "named: dog on desktop as dog's session on this computer\n",
        "",
    )


def test_session_name_refuses_an_empty_name(tmp_path: Any):
    """Given a computer where dog starts
    When records runs `session name` with a name of spaces alone
    Then it exits 1 saying to give the name as ListAgents lists it"""
    assert records(_first_start(str(tmp_path)), "session", "name", "  ") == (
        1,
        "",
        "records: the session's name is empty: give dog's session's name as ListAgents lists it.\n",
    )
