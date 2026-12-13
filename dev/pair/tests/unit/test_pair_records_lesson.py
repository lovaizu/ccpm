"""The unit cases of records' `lesson keep`, by which each lesson the user agreed to reaches every
computer of theirs in their words, with no secret in it."""

from __future__ import annotations

from typing import Any

import pytest
from private_bench import (
    LESSON,
    LESSON_LINE,
    YEN,
    YEN_LINE,
    computer,
    on_github,
    records,
    unreachable,
)


def test_keep_puts_the_lesson_on_github_as_given_and_lists_it_in_the_index(
    github: str, tmp_path: Any
):
    """Given a computer and the private repository, empty
    When records keeps a note of Claude Code's as the lesson design-before-building
    Then it exits 0 printing that knowledge/design-before-building.md was sent, and GitHub holds
    the note word for word and an index whose line gives its name and description"""
    desktop = computer(github, str(tmp_path), "desktop")
    kept = records(desktop, "lesson", "keep", "design-before-building", given=LESSON)
    assert kept == (0, "sent: knowledge/design-before-building.md\n", "")
    assert on_github(github, "knowledge/design-before-building.md") == LESSON
    assert on_github(github, "knowledge/README.md") == LESSON_LINE


def test_keep_lists_several_lessons_in_the_index_by_their_file_names(github: str, tmp_path: Any):
    """Given a computer that kept the lesson yen-without-decimals
    When records keeps design-before-building, whose name comes first
    Then GitHub's index lists design-before-building first, then yen-without-decimals"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "lesson", "keep", "yen-without-decimals", given=YEN)
    records(desktop, "lesson", "keep", "design-before-building", given=LESSON)
    assert on_github(github, "knowledge/README.md") == LESSON_LINE + YEN_LINE


def test_keep_out_of_github_s_reach_commits_the_lesson_and_the_next_write_sends_it(
    github: str, tmp_path: Any
):
    """Given a computer with its clone, and GitHub out of its reach
    When records keeps a lesson, and then another once GitHub is in reach
    Then the first exits 0 saying the lesson is kept but not sent, and after the second GitHub
    holds both lessons"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with unreachable(github):
        code, printed, said = records(
            desktop, "lesson", "keep", "design-before-building", given=LESSON
        )
    assert (code, said) == (0, "")
    assert printed.startswith(
        "kept, not sent: knowledge/design-before-building.md, as GitHub can't be reached: "
    )
    assert printed.endswith(". The next write sends it.\n")
    records(desktop, "lesson", "keep", "yen-without-decimals", given=YEN)
    assert on_github(github, "knowledge/README.md") == LESSON_LINE + YEN_LINE


@pytest.mark.parametrize(
    ("words", "secret"),
    [
        pytest.param(
            "Push with GH_TOKEN=ghp_0123456789abcdefghijABCDEFGHIJ012345.",
            "a GitHub token",
            id="GitHub token",
        ),
        pytest.param(
            "The key of the shop's API is sk-ant-api03-AbCdEfGhIjKlMnOpQrStUv.",
            "an API key",
            id="API key",
        ),
        pytest.param("-----BEGIN OPENSSH PRIVATE KEY-----", "a private key", id="private key"),
        pytest.param("The staging login is password: hunter2hunter2.", "a password", id="password"),
    ],
)
def test_keep_refuses_a_lesson_that_holds_a_secret(
    github: str, tmp_path: Any, words: str, secret: str
):
    """Given a lesson whose sixth line holds a token, a key, or a password
    When records keeps it
    Then it exits 1 naming the kind of secret and its line, without the secret, and GitHub holds
    no such lesson"""
    desktop = computer(github, str(tmp_path), "desktop")
    lesson = f"---\nname: staging\ndescription: how to reach staging\n---\n\n{words}\n"
    assert records(desktop, "lesson", "keep", "staging", given=lesson) == (
        1,
        "",
        (
            f"records: the lesson holds what looks like {secret} on line 6, and pair keeps no"
            " secret in the private repository. Keep the lesson without it, such as by naming"
            " where the secret lies.\n"
        ),
    )
    assert on_github(github, "knowledge/staging.md") is None


def test_keep_refuses_a_lesson_without_a_name_and_a_description_in_its_front_matter(
    github: str, tmp_path: Any
):
    """Given a lesson whose front matter gives its name but no description
    When records keeps it
    Then it exits 1 saying what the front matter must give, and GitHub holds no such lesson"""
    desktop = computer(github, str(tmp_path), "desktop")
    lesson = "---\nname: staging\n---\n\nReach staging through the VPN.\n"
    assert records(desktop, "lesson", "keep", "staging", given=lesson) == (
        1,
        "",
        (
            "records: the lesson's front matter must give its name and description, between lines"
            " of ---, as Claude Code keeps a note, so that the index lists it.\n"
        ),
    )
    assert on_github(github, "knowledge/staging.md") is None


@pytest.mark.parametrize(
    "name",
    [
        pytest.param("README", id="the index's own name"),
        pytest.param("readme", id="the index's own name in other letters' case"),
        pytest.param("index", id="the index's name of an earlier pair"),
        pytest.param("../work/x", id="a path out of knowledge/"),
        pytest.param("design before building", id="spaces"),
    ],
)
def test_keep_refuses_a_name_that_isn_t_a_lesson_s_file_name(github: str, tmp_path: Any, name: str):
    """Given a name that isn't a lesson's file name: the index's own or an earlier pair's, a path,
    or one with spaces
    When records keeps a lesson by it
    Then it exits 1 saying what a lesson's name takes"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "lesson", "keep", name, given=LESSON) == (
        1,
        "",
        (
            f"records: {name!r} isn't a lesson's name: give its file name without .md, of letters,"
            " digits, '.', '_', and '-', other than README and index, such as"
            " design-before-building.\n"
        ),
    )
