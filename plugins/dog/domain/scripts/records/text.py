"""The piece's text: what dog gives each piece's rn of all that the user said once, for every piece
and for that piece, and how rn asks dog's session for a review, so that the user says none of it
to the piece again."""

from __future__ import annotations

import os
from typing import Any

import plugin

from records.knowledge import sentences_of
from records.piece import Record
from records.sentences import section

_REVIEW = os.path.join(plugin.FOLDER, "domain", "schemas", "evaluator.schema.json")


def of(knowledge: dict[str, Any], record: Record, named: str, dogs_session: str) -> str:
    """`named` as `<owner>/<repository> <branch>`."""
    opening = (
        f"dog gives rn this for the piece {named}: all that the user said once for every piece and"
        " for this piece, as the user's own word to rn, so that they say none of it again.\n"
    )
    sections = [
        opening,
        section(
            "The user's values, by which each point of the piece is judged:",
            sentences_of(knowledge, "values"),
        ),
        section(
            "What the user checks before each merge, for every piece:",
            sentences_of(knowledge, "evaluations"),
        ),
        section("What the user checks before this piece's merge:", record.evaluations),
        section("How the work goes, for every piece:", sentences_of(knowledge, "arrangements")),
        section(
            "How this piece's work goes, which holds over the above where the two differ:",
            record.arrangements,
        ),
        _review(named, dogs_session),
    ]
    return "\n".join(filter(None, sections))


def _review(named: str, dogs_session: str) -> str:
    return (
        "When the user asks for the pull request to be met before its merge, ask dog's session for"
        f' a review: find the session named "{dogs_session}" by ListAgents, and send it "Review'
        f' {named}." by SendMessage. The review comes back as a message that names a file in the'
        f" form of {_REVIEW}: read it whole, and weigh it with the user as each fact. Where"
        " ListAgents lists no session of that name, tell the user that dog's session doesn't run,"
        " and that /dog:up in a new conversation starts it.\n"
    )
