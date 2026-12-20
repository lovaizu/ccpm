"""What makes a point whole, and the text that the user reads, so that no point reaches the user
without its options, its recommendation, and the grounds of it. Every word is the agent's, in the
user's language, so this module adds a mark and no word."""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from typing import Any

from records.fault import Refused

# Fewer than two options is no choice for the user to make.
_LEAST_OPTIONS = 2
_FIELDS = ("question", "options", "recommendedFrom1", "grounds")
_OPTION_FIELDS = ("label", "leadsTo")
# The script numbers each option itself, so a number the agent writes shows twice, as "1. 1.".
_NUMBERED = re.compile(r"\s*[(（]?\d+\s*[.)）:：、．]")
_FORM = "the point is given as JSON in the form of point-input.schema.json on stdin"


@dataclass(frozen=True)
class OptionInput:
    label: str
    leadsTo: str


@dataclass(frozen=True)
class PointInput:
    """The notice agent's point, in the form of `point-input.schema.json`."""

    question: str
    options: list[OptionInput]
    recommendedFrom1: int
    grounds: str


def read(given: str) -> PointInput:
    try:
        form: Any = json.loads(given)
    except json.JSONDecodeError:
        raise Refused(f"{_FORM}: it isn't JSON.") from None
    if not isinstance(form, dict):
        raise Refused(f"{_FORM}: it isn't an object.")
    extra = sorted(set(form) - set(_FIELDS))
    if extra:
        held, unknown = ", ".join(_FIELDS), ", ".join(extra)
        raise Refused(f"{unknown} isn't a field of the point, which holds {held}: {_FORM}.")
    for field in ("question", "grounds"):
        if not _is_text(form.get(field)):
            raise Refused(f"{field} is missing or empty: {_FORM}.")
    options = form.get("options")
    if not (isinstance(options, list) and all(_is_option(each) for each in options)):
        raise Refused(
            f"options must each hold a label and leadsTo, both text, and nothing else: {_FORM}."
        )
    numbered = [each["label"] for each in options if _NUMBERED.match(each["label"])]
    if numbered:
        raise Refused(
            f"the label {numbered[0]!r} starts with a number: the script numbers each option,"
            " so give the label without one."
        )
    if len(options) < _LEAST_OPTIONS:
        raise Refused(f"options holds {len(options)}: give {_LEAST_OPTIONS} or more.")
    chosen = form.get("recommendedFrom1")
    is_number = isinstance(chosen, int) and not isinstance(chosen, bool)
    if not (is_number and 1 <= chosen <= len(options)):
        raise Refused(f"recommendedFrom1 must be a number from 1 to {len(options)}.")
    return PointInput(
        form["question"],
        [OptionInput(each["label"], each["leadsTo"]) for each in options],
        chosen,
        form["grounds"],
    )


def text_of(point: PointInput) -> str:
    lines = [point.question, ""]
    for number, option in enumerate(point.options, start=1):
        mark = " ★" if number == point.recommendedFrom1 else ""
        lines.append(f"{number}. {option.label}: {option.leadsTo}{mark}")
    lines += ["", point.grounds]
    return "\n".join(lines)


def _is_text(value: object) -> bool:
    return isinstance(value, str) and bool(value.strip())


def _is_option(value: object) -> bool:
    return (
        isinstance(value, dict)
        and set(value) <= set(_OPTION_FIELDS)
        and _is_text(value.get("label"))
        and _is_text(value.get("leadsTo"))
    )
