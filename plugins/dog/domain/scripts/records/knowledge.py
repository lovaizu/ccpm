"""The user's knowledge in one JSON file: the few values that each piece's rn and dog's evaluator
judge by, and the evaluations and arrangements for every piece, so that every piece goes as the
user said once, and the file never piles up a rule for each case."""

from __future__ import annotations

import json
import os
from typing import TYPE_CHECKING, Any

from records import secret
from records.fault import Refused

if TYPE_CHECKING:
    # typing has TypeGuard from Python 3.10 on, and dog runs on 3.9 too.
    from typing import TypeGuard

FILE = "knowledge.json"
# The lists beside the values, each of which may be missing, as the user's first word to dog holds
# their values alone, and each list starts only once the user settles its first sentence.
_LISTS = ("evaluations", "arrangements")


def check(text: str) -> dict[str, Any]:
    try:
        held = json.loads(text)
    except ValueError as error:
        raise Refused(f"the knowledge isn't JSON: {error}.") from None
    if not _in_form(held):
        raise Refused(
            "the knowledge must be a JSON object of values, a list of the user's values in their"
            " words, a string each, with or without evaluations, what the user checks before each"
            " merge of every piece, and arrangements, how every piece's work goes, each a list of"
            ' a sentence each, such as {"values": ["Judge from the purpose"], "evaluations":'
            ' ["Each command in the README runs as written."], "arrangements": ["When the user is'
            ' to try something for real, rn tells them the exact steps."]}, as'
            " domain/schemas/knowledge.schema.json gives it."
        )
    held_secret = secret.found_in(text)
    if held_secret:
        raise Refused(
            f"the knowledge holds what looks like {held_secret}, and dog keeps no secret in the"
            " private repository. Keep the knowledge without it."
        )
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


def values_of(knowledge: dict[str, Any]) -> list[str]:
    values = knowledge.get("values")
    return values if _are_values(values) else []


def sentences_of(knowledge: dict[str, Any], field: str) -> list[str]:
    sentences = knowledge.get(field)
    return sentences if _are_sentences(sentences) else []


def shown(clone: str) -> str:
    """The values, and the evaluations and arrangements for every piece, as `repository sync`
    prints them under the clone's folder, so that each start of dog has them in front of it before
    it acts on a piece."""
    knowledge = held(clone)
    values = values_of(knowledge)
    if values:
        shown_values = "values:\n" + listed(values)
    else:
        shown_values = "values: none kept. Ask the user what few things they value in their work.\n"
    return (
        shown_values
        + _shown_if_any(
            "evaluations for every piece, beside which a piece's own hold too:\n",
            sentences_of(knowledge, "evaluations"),
        )
        + _shown_if_any(
            "arrangements for every piece, which a piece's own hold over where the two differ:\n",
            sentences_of(knowledge, "arrangements"),
        )
    )


def listed(sentences: list[str]) -> str:
    return "".join(f"- {sentence}\n" for sentence in sentences)


def _shown_if_any(heading: str, sentences: list[str]) -> str:
    return heading + listed(sentences) if sentences else ""


def _in_form(read: object) -> TypeGuard[dict[str, Any]]:
    return (
        isinstance(read, dict)
        and "values" in read
        and set(read) <= {"values", *_LISTS}
        and _are_values(read["values"])
        and all(_are_sentences(read.get(field, [])) for field in _LISTS)
    )


def _are_values(read: Any) -> TypeGuard[list[str]]:
    return _are_sentences(read) and len(read) > 0


def _are_sentences(read: Any) -> TypeGuard[list[str]]:
    return isinstance(read, list) and all(isinstance(each, str) and each.strip() for each in read)
