"""The unit cases of records' `knowledge keep`, by which the user's few values reach every computer
of theirs in their words, in the form that pair reads, with no secret in them."""

from __future__ import annotations

from typing import Any

import pytest
from private_bench import (
    KNOWLEDGE,
    KNOWLEDGE_WRITTEN,
    LATER,
    LATER_WRITTEN,
    computer,
    on_github,
    records,
    unreachable,
)

_FORM = (
    "records: the knowledge must be a JSON object of values alone, a list of the user's values in"
    ' their words, a string each, such as {"values": ["Judge from the purpose"]}, as'
    " domain/schemas/knowledge.schema.json gives it.\n"
)


def test_keep_puts_the_knowledge_on_github_in_the_user_s_words(github: str, tmp_path: Any):
    """Given a computer and the private repository, empty
    When records keeps the user's two values
    Then it exits 0 printing that knowledge.json was sent, and GitHub holds it with each value in
    the user's own letters"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "knowledge", "keep", given=KNOWLEDGE) == (
        0,
        "sent: knowledge.json\n",
        "",
    )
    assert on_github(github, "knowledge.json") == KNOWLEDGE_WRITTEN


def test_keep_replaces_the_knowledge_whole(github: str, tmp_path: Any):
    """Given a computer that kept two values
    When records keeps one value, as the user dropped the other
    Then GitHub holds the one value alone"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "knowledge", "keep", given=KNOWLEDGE)
    records(desktop, "knowledge", "keep", given=LATER)
    assert on_github(github, "knowledge.json") == LATER_WRITTEN


def test_keep_out_of_github_s_reach_commits_the_knowledge_and_the_next_write_sends_it(
    github: str, tmp_path: Any
):
    """Given a computer with its clone, and GitHub out of its reach
    When records keeps the knowledge, and then syncs once GitHub is in reach
    Then the keep exits 0 saying it's kept but not sent, and after the sync GitHub holds it"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "repository", "sync")
    with unreachable(github):
        code, printed, said = records(desktop, "knowledge", "keep", given=KNOWLEDGE)
    assert (code, said) == (0, "")
    assert printed.startswith("kept, not sent: knowledge.json, as GitHub can't be reached: ")
    assert printed.endswith(". The next write sends it.\n")
    records(desktop, "repository", "sync")
    assert on_github(github, "knowledge.json") == KNOWLEDGE_WRITTEN


@pytest.mark.parametrize(
    "given",
    [
        pytest.param('["目的から判断する"]', id="a list, not an object"),
        pytest.param('{"values": []}', id="no value"),
        pytest.param('{"values": ["目的から判断する", ""]}', id="an empty value"),
        pytest.param('{"values": ["目的から判断する", 1]}', id="a value that isn't a string"),
        pytest.param('{"values": "目的から判断する"}', id="values as one string"),
        pytest.param("{}", id="no values"),
        pytest.param(
            '{"values": ["目的から判断する"], "lessons": ["円は小数なし"]}',
            id="a field that the form hasn't",
        ),
    ],
)
def test_keep_refuses_knowledge_out_of_its_form(github: str, tmp_path: Any, given: str):
    """Given knowledge that isn't an object of a non-empty list of non-empty strings alone
    When records keeps it
    Then it exits 1 saying the form, and GitHub holds no knowledge"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "knowledge", "keep", given=given) == (1, "", _FORM)
    assert on_github(github, "knowledge.json") is None


def test_keep_refuses_knowledge_that_isn_t_json(github: str, tmp_path: Any):
    """Given knowledge written as a Markdown list, not JSON
    When records keeps it
    Then it exits 1 saying it isn't JSON, and GitHub holds no knowledge"""
    desktop = computer(github, str(tmp_path), "desktop")
    code, printed, said = records(desktop, "knowledge", "keep", given="- 目的から判断する\n")
    assert (code, printed) == (1, "")
    assert said.startswith("records: the knowledge isn't JSON: ")
    assert on_github(github, "knowledge.json") is None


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
def test_keep_refuses_knowledge_that_holds_a_secret(
    github: str, tmp_path: Any, words: str, secret: str
):
    """Given knowledge whose value on its third line holds a token, a key, or a password
    When records keeps it
    Then it exits 1 naming the kind of secret and its line, without the secret, and GitHub holds
    no knowledge"""
    desktop = computer(github, str(tmp_path), "desktop")
    given = f'{{\n  "values": [\n    "{words}"\n  ]\n}}\n'
    assert records(desktop, "knowledge", "keep", given=given) == (
        1,
        "",
        (
            f"records: the knowledge holds what looks like {secret} on line 3, and pair keeps no"
            " secret in the private repository. Keep the values without it.\n"
        ),
    )
    assert on_github(github, "knowledge.json") is None
