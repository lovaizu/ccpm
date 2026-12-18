"""The user's knowledge in one JSON file: the few values that pair judges each point by, so that
pair judges as the user does, and the file never piles up a rule for each case."""

from __future__ import annotations

import json
import os
from typing import Any

from records import secret
from records.fault import Refused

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


def _are_values(values: Any) -> bool:
    return (
        isinstance(values, list)
        and len(values) > 0
        and all(isinstance(value, str) and value.strip() for value in values)
    )
