"""How dog's scripts say what stopped them, so that whoever ran one knows who can clear it."""

from __future__ import annotations

from typing import Callable

Answer = tuple[int, str, str]


class Refused(Exception):
    """An act that a script won't do as asked, said so that whoever ran it can mend its input."""


class CantRun(Exception):
    """A step that couldn't run, said so that the script claims nothing it didn't do."""


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except Refused as refused:
        return 1, "", f"{script}: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"{script}: {stopped}\n"
