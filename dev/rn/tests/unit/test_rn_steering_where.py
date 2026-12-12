from __future__ import annotations

import pytest
import rn_files
from steering.where import told

WHOLE = "ヒアリング › 要件 › 設計 › 開発とテスト › リファクタリング › 検査"


def test_the_hearing_shows_itself_as_where_the_work_stands_and_the_agreement_it_waits_on() -> None:
    """Given a flow of the hearing alone, its agreement awaited.
    When the line is built.
    Then it's the hearing in brackets, then the user's agreement as what waits on them."""
    line = told(rn_files.held_flow(rn_files.HEARING, "hearing"))
    assert line == "[ヒアリング] — 目指すものと流れへのあなたの同意"


def test_a_stage_in_the_users_hands_shows_their_word_as_what_waits() -> None:
    """Given the basic flow whole, standing in the requirements, what they made in the user's
    hands.
    When the line is built.
    Then it's the six stages in their order, the requirements in brackets, then the user's word on
    the requirements as what waits on them."""
    line = told(rn_files.standing_at("requirements", "handed"))
    assert line == (
        "ヒアリング › [要件] › 設計 › 開発とテスト › リファクタリング › 検査"
        " — 求めるものが正しいかのあなたの言葉"
    )


@pytest.mark.parametrize(
    ("at", "shown"),
    [
        ("design", "ヒアリング › 要件 › [設計] › 開発とテスト › リファクタリング › 検査"),
        ("inspection", "ヒアリング › 要件 › 設計 › 開発とテスト › リファクタリング › [検査]"),
    ],
    ids=["still-making", "the-inspection"],
)
def test_while_nothing_is_in_the_users_hands_nothing_waits_on_them(at: str, shown: str) -> None:
    """Given the basic flow whole, standing in the design with its word awaited, as it still
    makes, or in the inspection, its pass awaited.
    When the line is built.
    Then it's the six stages in their order, the one where the work stands in brackets, then that
    nothing waits on the user."""
    assert told(rn_files.standing_at(at)) == f"{shown} — あなたを待つものはありません"


def test_an_ended_flow_shows_no_stage_as_where_the_work_stands() -> None:
    """Given the basic flow whole, ended.
    When the line is built.
    Then it's the six stages in their order, none in brackets, then that nothing waits on the
    user."""
    assert told(rn_files.standing_at(None)) == f"{WHOLE} — あなたを待つものはありません"


def test_the_line_shows_only_the_stages_that_the_flow_takes() -> None:
    """Given a flow of the hearing given, the design unseen, and development and tests, standing
    in the design.
    When the line is built.
    Then it's the hearing, the design in brackets, and development and tests, then that nothing
    waits on the user."""
    stages = [
        {"stage": "hearing", "word": "awaited"},
        {"stage": "design"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    line = told(rn_files.standing_at("design", stages=stages))
    assert line == "ヒアリング › [設計] › 開発とテスト — あなたを待つものはありません"


def test_the_line_is_built_from_the_words_the_flow_holds() -> None:
    """Given a flow of the hearing alone, its agreement awaited, in the line's starting words.
    When the line is built.
    Then it's those words, the hearing in brackets, then the user's agreement as what waits on
    them, as the line reaches the user in the language that the flow's words hold."""
    flow = rn_files.held_flow(rn_files.HEARING, "hearing", rn_files.STARTING_WORDS)
    assert told(flow) == "[hearing] — your agreement to the aim and its flow"
