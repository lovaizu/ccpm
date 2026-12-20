"""The unit cases of how records keeps the names that dog keeps for a computer alone: the private
repository's, which the user gave dog there or pair before it, so that the next /dog:up there goes
on without asking, and dog's session's, by which each piece's session asks it for a review."""

from __future__ import annotations

import json
import os
from typing import Any

from private_bench import (
    BRANCH,
    KNOWLEDGE,
    KNOWLEDGE_WRITTEN,
    REPOSITORY,
    SHOP,
    github,
    on_github,
    records,
    unreachable,
)
from records.command import Outside

ASK = (
    "records: the user names their private repository on each computer where dog runs: ask them"
    " for it, as <owner>/<name>, and keep their answer by records repository name <owner>/<name>.\n"
)
_PAIRS = {"repository": f"{REPOSITORY}\n", "computer": "studio\n"}
_PAIRS_SESSION = f"sessions/{SHOP}/{BRANCH}.json"


def _first_start(folder: str) -> Outside:
    """A computer where dog runs for the first time."""
    data = os.path.join(folder, "data", "dog-ccpm")
    return Outside({"CLAUDE_PLUGIN_DATA": data}, "desktop.local", "https://github.com")


def _pair_kept(folder: str, files: dict[str, str]) -> str:
    """pair's data folder beside dog's, as Claude Code names it, holding each file given."""
    pairs = os.path.join(folder, "data", "pair-ccpm")
    for relative, text in files.items():
        path = os.path.join(pairs, relative)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    return pairs


def _files(folder: str) -> dict[str, str]:
    found = {}
    for top, _, names in os.walk(folder):
        for name in names:
            with open(os.path.join(top, name), encoding="utf-8") as f:
                found[os.path.relpath(os.path.join(top, name), folder)] = f.read()
    return found


def _pairs_session() -> str:
    """A session's record as pair kept it while the session ran."""
    return json.dumps(
        {
            "repository": SHOP,
            "branch": BRANCH,
            "checkout": "/home/kiyo/work/shop",
            "worktree": "/home/kiyo/.herdr/worktrees/shop/12-invoice-csv",
            "way": "herdr",
            "ids": {"workspace": "w8", "pane": "w8:p1"},
        }
    )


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


def test_the_name_that_pair_kept_is_taken_over_at_dog_s_first_start(tmp_path: Any):
    """Given a computer where pair kept the private repository's name and the computer's name
    studio, and stopped each of its sessions, and where dog runs for the first time
    When records runs `repository name`
    Then it exits 0 printing the name that pair kept, and pair's data folder is as it was"""
    pairs = _pair_kept(str(tmp_path), _PAIRS)
    assert records(_first_start(str(tmp_path)), "repository", "name") == (0, REPOSITORY + "\n", "")
    assert _files(pairs) == _PAIRS


def test_the_computer_s_name_that_pair_kept_names_the_computer_in_dog_s_records(tmp_path: Any):
    """Given a computer whose host is desktop.local, where pair kept the computer's name studio,
    and whose names dog took over
    When records runs `piece take` there
    Then the piece's record names the computer studio, as pair's records did"""
    _pair_kept(str(tmp_path), _PAIRS)
    folder = str(tmp_path)
    desktop = _first_start(folder)._replace(github=github(folder))
    records(desktop, "repository", "name")
    records(desktop, "piece", "take", SHOP, BRANCH)
    code, printed, _ = records(desktop, "piece", "list")
    assert (code, json.loads(printed)["computer"]) == (0, "studio")


def test_a_write_that_pair_kept_but_couldn_t_send_reaches_github_at_dog_s_first_sync(
    tmp_path: Any,
):
    """Given a computer where pair kept the user's knowledge in its clone while GitHub was out of
    its reach, and stopped each of its sessions, and where dog runs for the first time
    When records runs `repository name`, then `repository sync`
    Then GitHub holds the knowledge that pair kept"""
    folder = str(tmp_path)
    hub = github(folder)
    pairs = os.path.join(folder, "data", "pair-ccpm")
    # pair's records script, which dog's grew from, keeps its clone in the same form.
    paired = Outside({"CLAUDE_PLUGIN_DATA": pairs}, "studio.local", hub)
    records(paired, "repository", "name", REPOSITORY)
    records(paired, "repository", "sync")
    with unreachable(hub):
        records(paired, "knowledge", "keep", given=KNOWLEDGE)
    desktop = _first_start(folder)._replace(github=hub)
    records(desktop, "repository", "name")
    records(desktop, "repository", "sync")
    assert on_github(hub, "knowledge.json") == KNOWLEDGE_WRITTEN


def test_the_name_that_pair_kept_is_refused_while_pair_runs_a_session(tmp_path: Any):
    """Given a computer where pair kept the private repository's name and still runs the session
    of lovaizu/shop 12-invoice-csv
    When records runs `repository name` at dog's first start there, and again
    Then each exits 1 naming the session and saying to stop pair by /pair:dn first, as dog keeps no
    name, and pair's data folder is as it was"""
    kept = {**_PAIRS, _PAIRS_SESSION: _pairs_session()}
    pairs = _pair_kept(str(tmp_path), kept)
    first = _first_start(str(tmp_path))
    refused = (
        1,
        "",
        (
            f"records: pair still runs the session of {SHOP} {BRANCH} on this computer: have the"
            " user stop pair by /pair:dn in pair's conversation, then start dog again.\n"
        ),
    )
    assert records(first, "repository", "name") == refused
    assert records(first, "repository", "name") == refused
    assert _files(pairs) == kept


def test_a_first_start_where_pair_kept_no_name_prints_nothing(tmp_path: Any):
    """Given a computer where pair ran without the user naming its private repository
    When records runs `repository name` at dog's first start there
    Then it exits 0 printing nothing, so that dog asks the user"""
    os.makedirs(os.path.join(str(tmp_path), "data", "pair-ccpm"))
    assert records(_first_start(str(tmp_path)), "repository", "name") == (0, "", "")


def test_the_name_dog_keeps_holds_over_the_one_pair_kept(tmp_path: Any):
    """Given a computer where pair kept one private repository's name, and the user named
    lovaizu/notes to dog
    When records runs `repository name`
    Then it prints lovaizu/notes"""
    _pair_kept(str(tmp_path), _PAIRS)
    desktop = _first_start(str(tmp_path))
    records(desktop, "repository", "name", "lovaizu/notes")
    assert records(desktop, "repository", "name") == (0, "lovaizu/notes\n", "")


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
