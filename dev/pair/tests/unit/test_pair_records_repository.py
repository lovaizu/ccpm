"""The unit cases of records' `repository sync`, by which a conversation of pair on any computer
starts from what every computer kept."""

from __future__ import annotations

import os
from typing import Any

import pytest
from private_bench import (
    GH_LOGIN,
    LESSON,
    LESSON_LINE,
    YEN,
    YEN_LINE,
    clone_of,
    computer,
    github_asking_a_login,
    on_github,
    pushed_by_hand,
    records,
    unreachable,
)
from records import about

_EARLIER_README = """# pair's records

This private repository holds what [pair](https://github.com/lovaizu/ccpm/tree/main/plugins/pair)
keeps for its user, so that each of their computers picks up the same lessons and work.

- `knowledge/`: the lessons that the user agreed to, a file each, listed in `knowledge/README.md`,
  so that a conversation reads the list at its start and a lesson whole only when its case comes.
- `work/`: a record of each piece of work under way, by its repository and branch, so that every
  computer knows where the piece stands and which computer runs it.
- `archive/`: the record of each piece once it ends, for the user to look back on.

Only pair's records script writes here, so that each record keeps its form and holds no secret.
"""


def _read(path: str) -> str:
    with open(path, encoding="utf-8") as f:
        return f.read()


def test_sync_clones_the_empty_private_repository_and_gives_github_its_readme_and_an_empty_index(
    github: str, tmp_path: Any
):
    """Given the user's private repository on GitHub, empty as they made it, and a computer that
    never ran pair
    When records runs `repository sync` there
    Then it exits 0 printing the clone's folder in pair's data folder, and GitHub holds on main a
    README.md that says what the repository holds, and knowledge/README.md, empty"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "repository", "sync") == (0, clone_of(desktop) + "\n", "")
    assert (
        on_github(github, "README.md"),
        on_github(github, "knowledge/README.md"),
    ) == (about.TEXT, "")


def test_sync_leaves_the_readme_that_github_holds_as_it_is(github: str, tmp_path: Any):
    """Given GitHub holding a README.md of the private repository's
    When records runs `repository sync`
    Then GitHub's README.md is still the one it held"""
    pushed_by_hand(github, str(tmp_path), "README.md", "# Mine\n")
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    assert on_github(github, "README.md") == "# Mine\n"


def test_sync_rewrites_the_readme_that_an_earlier_pair_wrote_to_pair_s_current_one(
    github: str, tmp_path: Any
):
    """Given GitHub holding the README.md that an earlier pair wrote, which says the user agreed to
    each lesson
    When records runs `repository sync`
    Then GitHub's README.md is pair's current one"""
    pushed_by_hand(github, str(tmp_path), "README.md", _EARLIER_README)
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    assert on_github(github, "README.md") == about.TEXT


def test_sync_moves_the_index_of_an_earlier_pair_to_knowledge_s_readme(github: str, tmp_path: Any):
    """Given GitHub holding a lesson and its index as knowledge/index.md, as an earlier pair wrote
    them
    When records runs `repository sync`
    Then GitHub holds the lesson, knowledge/README.md listing it, and no knowledge/index.md"""
    pushed_by_hand(github, str(tmp_path), "knowledge/design-before-building.md", LESSON)
    pushed_by_hand(github, str(tmp_path), "knowledge/index.md", LESSON_LINE)
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    assert (
        on_github(github, "knowledge/design-before-building.md"),
        on_github(github, "knowledge/README.md"),
        on_github(github, "knowledge/index.md"),
    ) == (LESSON, LESSON_LINE, None)


def test_sync_clones_with_the_login_of_gh_on_a_computer_whose_git_keeps_none(
    tmp_path: Any, monkeypatch: pytest.MonkeyPatch
):
    """Given GitHub asking git for a login, gh logged in, and a computer that never ran pair and
    whose git keeps no login for GitHub
    When records runs `repository sync` there
    Then the clone is made, its folder printed, and GitHub got gh's login"""
    github, programs = github_asking_a_login(str(tmp_path))
    monkeypatch.setenv("PATH", programs + os.pathsep + os.environ["PATH"])
    monkeypatch.setenv("GIT_TERMINAL_PROMPT", "0")
    desktop = computer(github, str(tmp_path), "desktop")
    code, printed, _ = records(desktop, "repository", "sync")
    assert (code, printed) == (0, clone_of(desktop) + "\n")
    assert _read(os.path.join(str(tmp_path), "login")) == GH_LOGIN


def test_sync_takes_in_the_lessons_that_another_computer_kept_since_its_last(
    github: str, tmp_path: Any
):
    """Given a laptop that synced while the private repository was empty, and a desktop that kept a
    lesson since
    When records runs `repository sync` on the laptop
    Then the laptop's clone holds the lesson as the desktop kept it, and its index lists it"""
    laptop = computer(github, str(tmp_path), "laptop")
    desktop = computer(github, str(tmp_path), "desktop")
    records(laptop, "repository", "sync")
    records(desktop, "lesson", "keep", "design-before-building", given=LESSON)
    assert records(laptop, "repository", "sync") == (0, clone_of(laptop) + "\n", "")
    knowledge = os.path.join(clone_of(laptop), "knowledge")
    assert _read(os.path.join(knowledge, "design-before-building.md")) == LESSON
    assert _read(os.path.join(knowledge, "README.md")) == LESSON_LINE


def test_sync_sends_the_lessons_two_computers_kept_apart_with_one_index_of_both(
    github: str, tmp_path: Any
):
    """Given a desktop that kept a lesson while GitHub was out of its reach, and a laptop that kept
    another lesson that reached GitHub
    When records runs `repository sync` on the desktop with GitHub in reach
    Then GitHub holds both lessons, and an index that lists both by their file names"""
    desktop = computer(github, str(tmp_path), "desktop")
    laptop = computer(github, str(tmp_path), "laptop")
    records(desktop, "repository", "sync")
    records(laptop, "repository", "sync")
    with unreachable(github):
        records(desktop, "lesson", "keep", "design-before-building", given=LESSON)
    records(laptop, "lesson", "keep", "yen-without-decimals", given=YEN)
    records(desktop, "repository", "sync")
    assert (
        on_github(github, "knowledge/design-before-building.md"),
        on_github(github, "knowledge/yen-without-decimals.md"),
        on_github(github, "knowledge/README.md"),
    ) == (LESSON, YEN, LESSON_LINE + YEN_LINE)


def test_sync_out_of_github_s_reach_goes_on_from_the_clone_saying_so(github: str, tmp_path: Any):
    """Given a computer with its clone of the private repository, and GitHub out of its reach
    When records runs `repository sync` there
    Then it exits 0 printing the clone's folder, and says on stderr that GitHub can't be reached,
    so that other computers' changes may be missing"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with unreachable(github):
        code, printed, said = records(desktop, "repository", "sync")
    assert (code, printed) == (0, clone_of(desktop) + "\n")
    assert said.startswith(
        "records: GitHub can't be reached, so the clone may miss what other computers kept since"
        " its last sync: "
    )


def test_sync_out_of_github_s_reach_on_a_computer_with_no_clone_exits_2_saying_why(
    github: str, tmp_path: Any
):
    """Given a computer that never ran pair, and GitHub out of its reach
    When records runs `repository sync` there
    Then it exits 2, having printed nothing, and says on stderr that git couldn't clone the private
    repository, with git's words"""
    desktop = computer(github, str(tmp_path), "desktop")
    with unreachable(github):
        code, printed, said = records(desktop, "repository", "sync")
    assert (code, printed) == (2, "")
    assert said.startswith(f"records: git clone --quiet {github}/lovaizu/double.git ")
    assert "failed: " in said
