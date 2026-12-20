"""The user's knowledge in one JSON file: the few values that pair judges each point by, so that
pair judges as the user does, and the file never piles up a rule for each case."""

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
_FIELDS = {"values"}


def check(text: str) -> dict[str, Any]:
    try:
        held = json.loads(text)
    except ValueError as error:
        raise Refused(f"the knowledge isn't JSON: {error}.") from None
    if not (isinstance(held, dict) and set(held) == _FIELDS and _are_values(held["values"])):
        raise Refused(
            "the knowledge must be a JSON object of values alone, a list of the user's values in"
            ' their words, a string each, such as {"values": ["Judge from the purpose"]}, as'
            " domain/schemas/knowledge.schema.json gives it."
        )
    held_secret = secret.found_in(text)
    if held_secret:
        raise Refused(
            f"the knowledge holds what looks like {held_secret}, and pair keeps no secret in the"
            " private repository. Keep the values without it."
        )
    return held


def write(clone: str, knowledge: dict[str, Any]) -> None:
    with open(os.path.join(clone, FILE), "w", encoding="utf-8") as f:
        f.write(json.dumps(knowledge, ensure_ascii=False, indent=2) + "\n")


def shown(clone: str) -> str:
    """The values as `repository sync` prints them under the clone's folder, so that each start of
    pair has them in front of it and never judges a point before reading them."""
    values = _held_values(clone)
    if not values:
        return "values: none kept. Ask the user what few things they value in their work.\n"
    return "values: judge each point by all of them.\n" + "".join(f"- {v}\n" for v in values)


def _held_values(clone: str) -> list[str]:
    """The clone's values, or none where its knowledge.json is missing or out of form."""
    try:
        with open(os.path.join(clone, FILE), encoding="utf-8") as f:
            held = json.load(f)
    except (OSError, ValueError):
        return []
    values = held.get("values") if isinstance(held, dict) else None
    return values if _are_values(values) else []


def _are_values(values: Any) -> TypeGuard[list[str]]:
    return (
        isinstance(values, list)
        and len(values) > 0
        and all(isinstance(value, str) and value.strip() for value in values)
    )
