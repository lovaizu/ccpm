from __future__ import annotations

import json
import os
from typing import NamedTuple

import plugin
from fault import Refused

from sessions.register import Place

_START = "/rn:up"
_INLINE = "dog-inline"
_FORM = (
    'must be a JSON object such as {"text": "<what records piece text prints>", "request": "<the'
    ' issue\'s URL and what the user said of it>", "options": ["--model", "opus"]}, with request'
    " only for a piece whose session never started, and options, claude's arguments, only where it"
    " starts with any."
)


class Given(NamedTuple):
    text: str
    request: str | None
    options: tuple[str, ...]


class Launch(NamedTuple):
    place: Place
    first_word: str
    options: tuple[str, ...]

    def advice_on_claudes_startup_question(self) -> str:
        return (
            "Claude Code asks a question as it starts, such as whether to trust the repository:"
            f" have the user run claude in {self.place.piece.checkout} once and answer it"
        )


def given_in(text: str) -> Given:
    try:
        held = json.loads(text)
    except ValueError as error:
        raise Refused(f"the start isn't JSON: {error}. It {_FORM}") from None
    in_form = (
        isinstance(held, dict)
        and set(held) <= {"text", "request", "options"}
        and _is_said(held.get("text"))
        and ("request" not in held or _is_said(held["request"]))
        and _are_arguments(held.get("options", []))
    )
    if not in_form:
        raise Refused(f"the start {_FORM}")
    request = held["request"].strip() if "request" in held else None
    return Given(held["text"], request, tuple(held.get("options", [])))


def of(place: Place, given: Given, data: str) -> Launch:
    opening = f"{_START} {given.request}" if given.request else _START
    dog = ("--plugin-dir", plugin.FOLDER) if os.path.basename(data) == _INLINE else ()
    return Launch(place, f"{opening}\n\n{given.text}", (*dog, *given.options))


def _is_said(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def _are_arguments(held: object) -> bool:
    return isinstance(held, list) and all(isinstance(each, str) for each in held)
