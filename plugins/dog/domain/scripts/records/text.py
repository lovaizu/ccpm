"""The piece's text: what dog gives each piece's rn of all that the user said once, for every piece
and for that piece, and how rn asks dog's session for a review, so that the user says none of it
to the piece again."""

from __future__ import annotations

import os
from typing import Any

from records import knowledge
from records.piece import Record

# dog's own folder, whose evaluator's schema the review comes back in.
_DOG = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
_REVIEW = os.path.join(_DOG, "domain", "schemas", "evaluator.schema.json")


def of(held: dict[str, Any], record: Record, named: str, session: str) -> str:
    """`named` as `<owner>/<repository> <branch>`, and `session` as the name of dog's session."""
    opening = (
        f"dog gives rn this for the piece {named}: all that the user said once for every piece and"
        " for this piece, as the user's own word to rn, so that they say none of it again.\n"
    )
    sections = [
        opening,
        _section(
            "The user's values, by which each point of the piece is judged:",
            knowledge.values_of(held),
        ),
        _section(
            "What the user checks before each merge, for every piece:",
            knowledge.sentences_of(held, "evaluations"),
        ),
        _section("What the user checks before this piece's merge:", list(record.evaluations)),
        _section(
            "How the work goes, for every piece:", knowledge.sentences_of(held, "arrangements")
        ),
        _section(
            "How this piece's work goes, which holds over the above where the two differ:",
            list(record.arrangements),
        ),
        _review(named, session),
    ]
    return "\n".join(section for section in sections if section)


def _section(heading: str, sentences: list[str]) -> str:
    return heading + "\n" + knowledge.listed(sentences) if sentences else ""


def _review(named: str, session: str) -> str:
    return (
        "When the user asks for the pull request to be met before its merge, ask dog's session for"
        f' a review: find the session named "{session}" by ListAgents, and send it "Review'
        f' {named}." by SendMessage. The review comes back as a message that names a file in the'
        f" form of {_REVIEW}: read it whole, and weigh it with the user as each fact. Where"
        " ListAgents lists no session of that name, tell the user that dog's session doesn't run,"
        " and that /dog:up in a new conversation starts it.\n"
    )
