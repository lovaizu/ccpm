from __future__ import annotations

from typing import Any

import pytest
from private_bench import (
    ARRANGED,
    ARRANGED_WRITTEN,
    EVALUATED,
    EVALUATED_WRITTEN,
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
    "records: the knowledge must be a JSON object of values, a list of the user's values in their"
    " words, a string each, with or without evaluations, what the user checks before each merge"
    " of every piece, and arrangements, how every piece's work goes, each a list of a sentence"
    ' each, such as {"values": ["Judge from the purpose"], "evaluations": ["Each command in the'
    ' README runs as written."], "arrangements": ["When the user is to try something for real, rn'
    ' tells them the exact steps."]}, as domain/schemas/knowledge.schema.json gives it.\n'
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


def test_keep_puts_the_arrangements_for_every_piece_on_github_beside_the_values(
    github: str, tmp_path: Any
):
    """Given a computer and the private repository, empty
    When records keeps the user's value with two arrangements for every piece
    Then it exits 0 printing that knowledge.json was sent, and GitHub holds the value and both
    arrangements in their order"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "knowledge", "keep", given=ARRANGED) == (
        0,
        "sent: knowledge.json\n",
        "",
    )
    assert on_github(github, "knowledge.json") == ARRANGED_WRITTEN


def test_keep_puts_the_evaluations_for_every_piece_on_github_between_values_and_arrangements(
    github: str, tmp_path: Any
):
    """Given a computer and the private repository, empty
    When records keeps the user's value with an evaluation and an arrangement for every piece
    Then it exits 0 printing that knowledge.json was sent, and GitHub holds the value, the
    evaluation, and the arrangement"""
    desktop = computer(github, str(tmp_path), "desktop")
    assert records(desktop, "knowledge", "keep", given=EVALUATED) == (
        0,
        "sent: knowledge.json\n",
        "",
    )
    assert on_github(github, "knowledge.json") == EVALUATED_WRITTEN


def test_keep_without_arrangements_drops_the_arrangements_kept_before(github: str, tmp_path: Any):
    """Given a computer that kept a value with two arrangements for every piece
    When records keeps the value alone, as the user said that neither holds any more
    Then GitHub holds the value alone"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "knowledge", "keep", given=ARRANGED)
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
        pytest.param(
            '{"values": ["目的から判断する"], "arrangements": "Tell the exact steps."}',
            id="arrangements as one string",
        ),
        pytest.param(
            '{"values": ["目的から判断する"], "evaluations": "Each command runs."}',
            id="evaluations as one string",
        ),
        pytest.param(
            '{"values": ["目的から判断する"], "evaluations": [""]}', id="an empty evaluation"
        ),
        pytest.param(
            '{"values": ["目的から判断する"], "arrangements": ["Tell the exact steps.", " "]}',
            id="a blank arrangement",
        ),
        pytest.param(
            '{"values": ["目的から判断する"], "arrangements": ["Tell the exact steps.", 1]}',
            id="an arrangement that isn't a string",
        ),
    ],
)
def test_keep_refuses_knowledge_out_of_its_form(github: str, tmp_path: Any, given: str):
    """Given knowledge that isn't an object of a non-empty list of values, with or without lists of
    evaluations and arrangements, each a string with words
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
            f"records: the knowledge holds what looks like {secret} on line 3, and dog keeps no"
            " secret in the private repository. Keep the knowledge without it.\n"
        ),
    )
    assert on_github(github, "knowledge.json") is None


def test_keep_refuses_an_arrangement_that_holds_a_secret(github: str, tmp_path: Any):
    """Given knowledge whose arrangement on its sixth line holds a GitHub token
    When records keeps it
    Then it exits 1 naming the kind of secret and its line, without the secret, and GitHub holds
    no knowledge"""
    desktop = computer(github, str(tmp_path), "desktop")
    given = (
        '{\n  "values": [\n    "目的から判断する"\n  ],\n  "arrangements": [\n'
        '    "dog pushes with GH_TOKEN=ghp_0123456789abcdefghijABCDEFGHIJ012345."\n  ]\n}\n'
    )
    assert records(desktop, "knowledge", "keep", given=given) == (
        1,
        "",
        (
            "records: the knowledge holds what looks like a GitHub token on line 6, and dog keeps"
            " no secret in the private repository. Keep the knowledge without it.\n"
        ),
    )
    assert on_github(github, "knowledge.json") is None


def test_keep_takes_a_short_word_after_password_as_words_of_a_value(github: str, tmp_path: Any):
    """Given knowledge whose value reads "password: ask", with fewer than eight characters after it
    When records keeps it
    Then it exits 0 and GitHub holds the value as given, as that is more likely the words of a
    value than a password"""
    desktop = computer(github, str(tmp_path), "desktop")
    given = '{"values": ["For each password: ask"]}'
    assert records(desktop, "knowledge", "keep", given=given) == (0, "sent: knowledge.json\n", "")
    kept = '{\n  "values": [\n    "For each password: ask"\n  ]\n}\n'
    assert on_github(github, "knowledge.json") == kept
