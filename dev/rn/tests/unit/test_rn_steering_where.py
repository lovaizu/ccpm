from __future__ import annotations

import pytest
import rn_files
from steering.where import line


def test_the_purpose_stage_alone_shows_itself_as_where_the_work_stands() -> None:
    """Given a flow of the purpose stage alone, its agreement awaited.
    When the line is built.
    Then it's the purpose stage in brackets, with no other stage, as none is left out yet."""
    assert line(rn_files.held_flow(rn_files.PURPOSE_OPEN, "purpose")) == "[目的と意図]"


@pytest.mark.parametrize(
    ("at", "shown"),
    [
        (
            "architecture",
            "目的と意図 › [アーキテクチャ] › 作成とテスト › リファクタリング › インスペクション",
        ),
        (None, "目的と意図 › アーキテクチャ › 作成とテスト › リファクタリング › インスペクション"),
    ],
    ids=["still-making", "ended"],
)
def test_the_line_names_the_stages_in_order_with_where_the_work_stands_in_brackets(
    at: str | None, shown: str
) -> None:
    """Given the basic flow whole, standing in the architecture, or ended.
    When the line is built.
    Then it's the five stages' names in their order, the one where the work stands in brackets,
    and none once the flow has ended, with no word of what waits on the user, as the message that
    carries the line says it."""
    assert line(rn_files.standing_at(at)) == shown


def test_the_line_says_which_stage_the_flow_leaves_out() -> None:
    """Given a flow with its stages settled, with no refactoring, standing in the architecture.
    When the line is built.
    Then it's the five stages' names, the refactoring's followed by the word for left out."""
    stages = [each for each in rn_files.HELD if each["stage"] != "refactoring"]
    assert line(rn_files.standing_at("architecture", stages=stages)) == (
        "目的と意図 › [アーキテクチャ] › 作成とテスト › リファクタリング (省略) › インスペクション"
    )


def test_the_line_is_built_from_the_names_the_flow_holds() -> None:
    """Given an older rn's course, standing in making and testing, in the English names.
    When the line is built.
    Then it's those names, as the line reaches the user in the language that the flow's names
    hold."""
    flow = rn_files.standing_at("making", stages=rn_files.COURSE, names=rn_files.STARTING_NAMES)
    assert line(flow) == (
        "Purpose and intent › Architecture (left out) › [Making and testing]"
        " › Refactoring (left out) › Inspection"
    )
