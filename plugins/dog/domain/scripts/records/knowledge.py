"""The form of the user's knowledge, the values and what holds for every piece, in one JSON file,
so that every piece goes as the user said once, and the file never piles up a rule for each
case."""

from __future__ import annotations

import json
import os
from typing import Any

from fault import Refused

from records import given
from records.sentences import SETTLED, are_sentences, section

FILE = "knowledge.json"
_FORM = (
    "the knowledge must be a JSON object of values, a list of the user's values in their words, a"
    " string each, with or without evaluations, what the user checks before each merge of every"
    " piece, and arrangements, how every piece's work goes, each a list of a sentence each, such"
    ' as {"values": ["Judge from the purpose"], "evaluations": ["Each command in the README runs'
    ' as written."], "arrangements": ["When the user is to try something for real, rn tells them'
    ' the exact steps."]}, as domain/schemas/knowledge.schema.json gives it.'
)


def check(text: str) -> dict[str, Any]:
    held = given.read(text, "knowledge")
    if not _in_form(held):
        raise Refused(_FORM)
    given.refuse_secret(text, "knowledge", "Keep the knowledge without it.")
    return held


def write(clone: str, knowledge: dict[str, Any]) -> None:
    with open(os.path.join(clone, FILE), "w", encoding="utf-8") as f:
        f.write(json.dumps(knowledge, ensure_ascii=False, indent=2) + "\n")


def held(clone: str) -> dict[str, Any]:
    """Read leniently, so that a start goes on and asks the user only for what it can't read."""
    try:
        with open(os.path.join(clone, FILE), encoding="utf-8") as f:
            read = json.load(f)
    except (OSError, ValueError):
        return {}
    return read if isinstance(read, dict) else {}


def sentences_of(knowledge: dict[str, Any], field: str) -> list[str]:
    sentences = knowledge.get(field, [])
    return sentences if are_sentences(sentences) else []


def shown(clone: str) -> str:
    """For each start of dog, which has them in front of it before it acts on a piece."""
    knowledge = held(clone)
    values = section("values:", sentences_of(knowledge, "values"))
    return (
        (values or "values: none kept. Ask the user what few things they value in their work.\n")
        + section(
            "evaluations for every piece, beside which a piece's own hold too:",
            sentences_of(knowledge, "evaluations"),
        )
        + section(
            "arrangements for every piece, which a piece's own hold over where the two differ:",
            sentences_of(knowledge, "arrangements"),
        )
    )


def _in_form(read: Any) -> bool:
    """The values alone must be there, as the user's first word to dog holds them alone, and each
    other list starts only once the user settles its first sentence."""
    return (
        isinstance(read, dict)
        and set(read) <= {"values", *SETTLED}
        and are_sentences(read.get("values"))
        and len(read["values"]) > 0
        and all(are_sentences(read.get(field, [])) for field in SETTLED)
    )
