"""The unit cases of records' `repository sync`, by which a conversation of dog on any computer
starts from what every computer kept."""

from __future__ import annotations

import os
from typing import Any

import pytest
from private_bench import (
    ARRANGED,
    EVALUATED,
    GH_LOGIN,
    KNOWLEDGE,
    KNOWLEDGE_WRITTEN,
    LATER,
    clone_of,
    computer,
    github_asking_a_login,
    on_github,
    pushed_by_hand,
    records,
    unreachable,
)
from records import about

_NONE = "values: none kept. Ask the user what few things they value in their work.\n"


def _read(path: str) -> str:
    with open(path, encoding="utf-8") as f:
        return f.read()


def test_sync_clones_the_empty_private_repository_and_gives_github_its_readme(
    github: str, tmp_path: Any
):
    """Given the user's private repository on GitHub, empty as they made it, and a computer that
    never ran dog
    When records runs `repository sync` there
    Then it exits 0 printing the clone's folder in dog's data folder and that no values are kept,
    and GitHub holds on main a README.md that says what the repository holds"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n" + _NONE, "")
    assert on_github(github, "README.md") == about.TEXT


def test_sync_leaves_the_readme_that_github_holds_as_it_is(github: str, tmp_path: Any):
    """Given GitHub holding a README.md of the private repository's
    When records runs `repository sync`
    Then GitHub's README.md is still the one it held"""
    pushed_by_hand(github, str(tmp_path), "README.md", "# Mine\n")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    assert on_github(github, "README.md") == "# Mine\n"


def test_sync_leaves_the_lessons_of_an_earlier_pair_as_they_are(github: str, tmp_path: Any):
    """Given GitHub holding a lesson and its index under knowledge/, as an earlier pair wrote them
    When records runs `repository sync`
    Then GitHub still holds both as they were, as only the user decides to remove them"""
    lesson = "---\nname: yen\ndescription: each amount in yen shows no decimals\n---\n"
    pushed_by_hand(github, str(tmp_path), "knowledge/yen.md", lesson)
    pushed_by_hand(github, str(tmp_path), "knowledge/README.md", "- [yen](yen.md)\n")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    assert (
        on_github(github, "knowledge/yen.md"),
        on_github(github, "knowledge/README.md"),
    ) == (lesson, "- [yen](yen.md)\n")


def test_sync_clones_with_the_login_of_gh_on_a_computer_whose_git_keeps_none(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch
):
    """Given GitHub asking git for a login, gh logged in, and a computer that never ran dog and
    whose git keeps no login for GitHub
    When records runs `repository sync` there
    Then the clone is made, its folder printed, and GitHub got gh's login"""
    github, programs = github_asking_a_login(str(tmp_path))
    monkeypatch.setenv("PATH", programs + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv("GIT_TERMINAL_PROMPT", "0")
    desktop = computer(github, str(tmp_path), "desktop")
    code, printed, _ = records(desktop, "repository", "sync")
    assert (code, printed) == (0, clone_of(desktop) + "\n" + _NONE)
    assert _read(os.path.join(str(tmp_path), "login")) == GH_LOGIN


def test_sync_takes_in_the_knowledge_that_another_computer_kept_since_its_last(
    github: str, tmp_path: Any
):
    """Given a laptop that synced while the private repository was empty, and a desktop that kept
    the user's knowledge since
    When records runs `repository sync` on the laptop
    Then the laptop's clone holds the knowledge as the desktop kept it, and the sync prints its
    values under the clone's folder, so that dog's start reads them"""
    laptop = computer(github, str(tmp_path), "laptop")
    desktop = computer(github, str(tmp_path), "desktop")
    records(laptop, "repository", "sync")
    records(desktop, "knowledge", "keep", given=KNOWLEDGE)
    shown = "values:\n- 目的とあるべき姿から判断する\n- 推測せず事実ベースで判断する\n"
    assert records(laptop, "repository", "sync") == (0, clone_of(laptop) + "\n" + shown, "")
    assert _read(os.path.join(clone_of(laptop), "knowledge.json")) == KNOWLEDGE_WRITTEN


def test_sync_prints_the_arrangements_for_every_piece_after_the_values(github: str, tmp_path: Any):
    """Given a computer that kept the user's value with two arrangements for every piece
    When records runs `repository sync` there
    Then it prints under the clone's folder the value, then each arrangement, with what holds where
    a piece's own differs, so that dog's start reads them before it acts on any piece"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "knowledge", "keep", given=ARRANGED)
    shown = (
        "values:\n"
        "- 目的とあるべき姿から判断する\n"
        "arrangements for every piece, which a piece's own hold over where the two differ:\n"
        "- The user reviews each deliverable through a spot URL on its files, which rn gives"
        " them.\n"
        "- When the user is to try something for real, rn tells them the exact steps.\n"
    )
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n" + shown, "")


def test_sync_prints_the_evaluations_for_every_piece_between_values_and_arrangements(
    github: str, tmp_path: Any
):
    """Given a computer that kept the user's value with an evaluation and an arrangement for every
    piece
    When records runs `repository sync` there
    Then it prints under the clone's folder the value, then the evaluation, with a piece's own
    holding beside it, then the arrangement"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "knowledge", "keep", given=EVALUATED)
    shown = (
        "values:\n"
        "- 目的とあるべき姿から判断する\n"
        "evaluations for every piece, beside which a piece's own hold too:\n"
        "- Each command in the README runs as written.\n"
        "arrangements for every piece, which a piece's own hold over where the two differ:\n"
        "- When the user is to try something for real, rn tells them the exact steps.\n"
    )
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n" + shown, "")


def test_sync_reads_the_knowledge_of_an_earlier_pair_as_one_with_no_arrangements(
    github: str, tmp_path: Any
):
    """Given GitHub holding knowledge.json with values alone, as pair 0.3.1 wrote it
    When records runs `repository sync`
    Then it prints the values alone under the clone's folder, and GitHub's knowledge.json is as it
    was"""
    pushed_by_hand(github, str(tmp_path), "knowledge.json", KNOWLEDGE_WRITTEN)
    desktop = computer(github, str(tmp_path), "desktop")
    shown = "values:\n- 目的とあるべき姿から判断する\n- 推測せず事実ベースで判断する\n"
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n" + shown, "")
    assert on_github(github, "knowledge.json") == KNOWLEDGE_WRITTEN


def test_sync_prints_the_values_alone_once_no_arrangement_for_every_piece_is_kept(
    github: str, tmp_path: Any
):
    """Given a computer that kept the user's value with an empty list of arrangements, as the user
    said that the last one no longer holds
    When records runs `repository sync` there
    Then it prints the value alone under the clone's folder"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(
        desktop,
        "knowledge",
        "keep",
        given='{"values": ["目的とあるべき姿から判断する"], "arrangements": []}',
    )
    shown = "values:\n- 目的とあるべき姿から判断する\n"
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n" + shown, "")


def test_sync_sends_the_knowledge_kept_out_of_reach_over_another_computer_s(
    github: str, tmp_path: Any
):
    """Given a desktop that kept the knowledge while GitHub was out of its reach, and a laptop that
    kept other knowledge that reached GitHub
    When records runs `repository sync` on the desktop with GitHub in reach
    Then GitHub holds the desktop's knowledge whole, as its commit comes on top of GitHub's"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "repository", "sync")
    records(laptop, "repository", "sync")
    with unreachable(github):
        records(desktop, "knowledge", "keep", given=KNOWLEDGE)
    records(laptop, "knowledge", "keep", given=LATER)
    records(desktop, "repository", "sync")
    assert on_github(github, "knowledge.json") == KNOWLEDGE_WRITTEN


def test_sync_out_of_github_s_reach_goes_on_from_the_clone_saying_so(github: str, tmp_path: Any):
    """Given a computer with its clone of the private repository, and GitHub out of its reach
    When records runs `repository sync` there
    Then it exits 0 printing the clone's folder, and says on stderr that GitHub can't be reached,
    so that other computers' changes may be missing"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with unreachable(github):
        code, printed, said = records(desktop, "repository", "sync")
    assert (code, printed) == (0, clone_of(desktop) + "\n" + _NONE)
    assert said.startswith(
        "records: GitHub can't be reached, so the clone may miss what other computers kept since"
        " its last sync: "
    )


def test_sync_out_of_github_s_reach_on_a_computer_with_no_clone_exits_2_saying_why(
    github: str, tmp_path: Any
):
    """Given a computer that never ran dog, and GitHub out of its reach
    When records runs `repository sync` there
    Then it exits 2, having printed nothing, and says on stderr that git couldn't clone the private
    repository, with git's words"""
    desktop = computer(github, str(tmp_path), "desktop")
    with unreachable(github):
        code, printed, said = records(desktop, "repository", "sync")
    assert (code, printed) == (2, "")
    assert said.startswith(f"records: git clone --quiet {github}/lovaizu/double.git ")
    assert "failed: " in said
