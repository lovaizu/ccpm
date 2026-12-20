"""The unit cases of records' `piece text`, by which each piece's rn gets all that the user said
once for every piece and for that piece, and how to ask dog's session for a review."""

from __future__ import annotations

import json
import os
from typing import Any

from dog_files import SCRIPTS
from private_bench import (
    ARRANGEMENTS,
    BRANCH,
    EVALUATED,
    EVALUATIONS,
    KNOWLEDGE,
    SHOP,
    computer,
    records,
)
from records.command import Outside

_SCHEMA = os.path.join(os.path.dirname(SCRIPTS), "schemas", "evaluator.schema.json")
_REVIEW = (
    "When the user asks for the pull request to be met before its merge, ask dog's session for a"
    ' review: find the session named "dog on desktop" by ListAgents, and send it "Review'
    f' {SHOP} {BRANCH}." by SendMessage. The review comes back as a message that names a file in'
    " the form of"
    f" {_SCHEMA}:"
    " read it whole, and weigh it with the user as each fact. Where ListAgents lists no session of"
    " that name, tell the user that dog's session doesn't run, and that /dog:up in a new"
    " conversation starts it.\n"
)
_OPENING = (
    f"dog gives rn this for the piece {SHOP} {BRANCH}: all that the user said once for every piece"
    " and for this piece, as the user's own word to rn, so that they say none of it again.\n"
)


def _desktop(github: str, tmp_path: Any, knowledge: str) -> Outside:
    """The desktop, where dog's session is named, the knowledge is kept, and the piece runs."""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "session", "name", "dog on desktop")
    records(desktop, "knowledge", "keep", given=knowledge)
    records(desktop, "piece", "take", SHOP, BRANCH)
    return desktop


def test_text_of_a_piece_with_values_alone_gives_them_and_how_to_ask_for_a_review(
    github: str, tmp_path: Any
):
    """Given the user's two values, no evaluation or arrangement for every piece or for the piece,
    and dog's session named dog on desktop
    When records runs `piece text` for the piece
    Then it exits 0 printing the opening, the values, and how to ask dog's session for a review,
    with no heading of what none is kept of"""
    desktop = _desktop(github, tmp_path, KNOWLEDGE)
    assert records(desktop, "piece", "text", SHOP, BRANCH) == (
        0,
        (
            f"{_OPENING}\n"
            "The user's values, by which each point of the piece is judged:\n"
            "- 目的とあるべき姿から判断する\n"
            "- 推測せず事実ベースで判断する\n"
            f"\n{_REVIEW}"
        ),
        "",
    )


def test_text_gives_what_holds_for_every_piece_and_for_the_piece_each_apart(
    github: str, tmp_path: Any
):
    """Given a value, an evaluation and an arrangement for every piece, and the piece's own
    evaluation and two arrangements
    When records runs `piece text` for the piece
    Then it prints the value, the evaluations for every piece and for the piece, and the
    arrangements for every piece and for the piece, with the piece's own holding over, in that
    order"""
    desktop = _desktop(github, tmp_path, EVALUATED)
    note = json.dumps({"evaluations": EVALUATIONS, "arrangements": ARRANGEMENTS})
    records(desktop, "piece", "note", SHOP, BRANCH, given=note)
    assert records(desktop, "piece", "text", SHOP, BRANCH) == (
        0,
        (
            f"{_OPENING}\n"
            "The user's values, by which each point of the piece is judged:\n"
            "- 目的とあるべき姿から判断する\n"
            "\nWhat the user checks before each merge, for every piece:\n"
            "- Each command in the README runs as written.\n"
            "\nWhat the user checks before this piece's merge:\n"
            f"- {EVALUATIONS[0]}\n"
            "\nHow the work goes, for every piece:\n"
            "- When the user is to try something for real, rn tells them the exact steps.\n"
            "\nHow this piece's work goes, which holds over the above where the two differ:\n"
            f"- {ARRANGEMENTS[0]}\n"
            f"- {ARRANGEMENTS[1]}\n"
            f"\n{_REVIEW}"
        ),
        "",
    )


def test_text_before_dog_s_session_is_named_is_refused(github: str, tmp_path: Any):
    """Given a piece that runs here, and no name kept of dog's session
    When records runs `piece text` for it
    Then it exits 1 saying to keep the name by records session name first"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "piece", "take", SHOP, BRANCH)
    assert records(desktop, "piece", "text", SHOP, BRANCH) == (
        1,
        "",
        (
            "records: dog's session has no name kept on this computer, by which the piece's session"
            " asks it for a review: keep it by records session name <name> first.\n"
        ),
    )


def test_text_of_a_piece_with_no_record_is_refused(github: str, tmp_path: Any):
    """Given dog's session named, and no record of the piece
    When records runs `piece text` for it
    Then it exits 1 saying that the piece isn't under way"""
    desktop = computer(github, str(tmp_path), "desktop")
    records(desktop, "session", "name", "dog on desktop")
    assert records(desktop, "piece", "text", SHOP, BRANCH) == (
        1,
        "",
        f"records: {SHOP} {BRANCH} isn't under way: take it first.\n",
    )
