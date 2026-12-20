"""The user's knowledge in one JSON file: the few values that pair judges each point by, and how
pair handles every piece, so that pair judges and works as the user said once, and the file never
piles up a rule for each case."""

from __future__ import annotations

import json
import os
from typing import TYPE_CHECKING, Any

from records import secret
from records.fault import Refused

if TYPE_CHECKING:
    # typing has TypeGuard from Python 3.10 on, and pair runs on 3.9 too.
    from typing import TypeGuard

FILE = "knowledge.json"
# The fields that the form takes, so that a field that pair doesn't read never lies in it unseen.
# arrangements may be missing, as a pair before them wrote the values alone.
_FIELDS = {"values", "arrangements"}


def check(text: str) -> dict[str, Any]:
    try:
        held = json.loads(text)
    except ValueError as error:
        raise Refused(f"the knowledge isn't JSON: {error}.") from None
    if not _in_form(held):
        raise Refused(
            "the knowledge must be a JSON object of values, a list of the user's values in their"
            " words, a string each, with or without arrangements, how pair handles every piece as a"
            ' list of a sentence each, such as {"values": ["Judge from the purpose"],'
            ' "arrangements": ["When the user is to try something for real, pair tells them the'
            ' exact steps."]}, as domain/schemas/knowledge.schema.json gives it.'
        )
    held_secret = secret.found_in(text)
    if held_secret:
        raise Refused(
            f"the knowledge holds what looks like {held_secret}, and pair keeps no secret in the"
            " private repository. Keep the knowledge without it."
        )
    return held


def write(clone: str, knowledge: dict[str, Any]) -> None:
    with open(os.path.join(clone, FILE), "w", encoding="utf-8") as f:
        f.write(json.dumps(knowledge, ensure_ascii=False, indent=2) + "\n")


def shown(clone: str) -> str:
    """The values and the arrangements for every piece as `repository sync` prints them under the
    clone's folder, so that each start of pair has them in front of it and never judges a point or
    acts on a piece before reading them."""
    held = _held(clone)
    return _shown_values(held.get("values")) + _shown_arrangements(held.get("arrangements"))


def _shown_values(values: Any) -> str:
    if not _are_values(values):
        return "values: none kept. Ask the user what few things they value in their work.\n"
    return "values: judge each point by all of them.\n" + _listed(values)


def _shown_arrangements(arrangements: Any) -> str:
    if not (_are_sentences(arrangements) and arrangements):
        return ""
    return (
        "arrangements for every piece: handle each piece by all of them, and by the piece's own"
        " where it says otherwise.\n" + _listed(arrangements)
    )


def _held(clone: str) -> dict[str, Any]:
    """Read leniently, so that a start goes on and asks the user only for what it can't read."""
    try:
        with open(os.path.join(clone, FILE), encoding="utf-8") as f:
            held = json.load(f)
    except (OSError, ValueError):
        return {}
    return held if isinstance(held, dict) else {}


def _listed(sentences: list[str]) -> str:
    return "".join(f"- {sentence}\n" for sentence in sentences)


def _in_form(held: object) -> TypeGuard[dict[str, Any]]:
    return (
        isinstance(held, dict)
        and "values" in held
        and set(held) <= _FIELDS
        and _are_values(held["values"])
        and _are_sentences(held.get("arrangements", []))
    )


def _are_values(held: Any) -> TypeGuard[list[str]]:
    return _are_sentences(held) and len(held) > 0


def _are_sentences(held: Any) -> TypeGuard[list[str]]:
    return isinstance(held, list) and all(isinstance(each, str) and each.strip() for each in held)
