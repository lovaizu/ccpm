from __future__ import annotations

import pytest
import rn_files
from steering.where import line


def test_the_hearing_alone_shows_itself_as_where_the_work_stands() -> None:
    """Given a flow of the hearing alone, its agreement awaited.
    When the line is built.
    Then it's the hearing in brackets."""
    assert line(rn_files.held_flow(rn_files.HEARING, "hearing")) == "[ヒアリング]"


@pytest.mark.parametrize(
    ("at", "word", "shown"),
    [
        (
            "requirements",
            "handed",
            "ヒアリング › [要件] › 設計 › 開発とテスト › リファクタリング › 受け入れテスト › 検査",
        ),
        (
            "design",
            None,
            "ヒアリング › 要件 › [設計] › 開発とテスト › リファクタリング › 受け入れテスト › 検査",
        ),
        (
            None,
            None,
            "ヒアリング › 要件 › 設計 › 開発とテスト › リファクタリング › 受け入れテスト › 検査",
        ),
    ],
    ids=["in-the-users-hands", "still-making", "ended"],
)
def test_the_line_names_the_stages_in_order_with_where_the_work_stands_in_brackets(
    at: str | None, word: str | None, shown: str
) -> None:
    """Given the basic flow whole, standing in the requirements with what they made in the user's
    hands, standing in the design, or ended.
    When the line is built.
    Then it's the seven stages' names in their order, the one where the work stands in brackets,
    and none once the flow has ended, with no word of what waits on the user, as the message that
    carries the line says it."""
    assert line(rn_files.standing_at(at, word)) == shown


def test_the_line_shows_only_the_stages_that_the_flow_takes() -> None:
    """Given a flow of the hearing given, the design, and development and tests, standing in the
    design.
    When the line is built.
    Then it's the hearing, the design in brackets, and development and tests."""
    stages = [
        {"stage": "hearing", "word": "awaited"},
        {"stage": "design"},
        {"stage": "development-and-tests", "word": "awaited"},
    ]
    assert (
        line(rn_files.standing_at("design", stages=stages)) == "ヒアリング › [設計] › 開発とテスト"
    )


def test_the_line_is_built_from_the_names_the_flow_holds() -> None:
    """Given an older rn's course, standing in development and tests, in the starting names.
    When the line is built.
    Then it's those names, development and tests in brackets, as the line reaches the user in the
    language that the flow's names hold."""
    flow = rn_files.standing_at(
        "development-and-tests", stages=rn_files.OLDER_RN_COURSE, names=rn_files.STARTING_NAMES
    )
    assert line(flow) == "hearing › [development and tests] › inspection"
