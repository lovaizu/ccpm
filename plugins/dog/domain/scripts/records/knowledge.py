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


def read_leniently(clone: str) -> dict[str, Any]:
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
    knowledge = read_leniently(clone)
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
    return (
        isinstance(read, dict)
        and set(read) <= {"values", *SETTLED}
        and are_sentences(read.get("values"))
        and len(read["values"]) > 0
        and all(are_sentences(read.get(field, [])) for field in SETTLED)
    )
