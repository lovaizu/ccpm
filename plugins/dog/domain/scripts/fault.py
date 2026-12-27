from __future__ import annotations

from typing import Callable

Answer = tuple[int, str, str]


class Refused(Exception):
    pass


class CantRun(Exception):
    pass


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except Refused as refused:
        return 1, "", f"{script}: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"{script}: {stopped}\n"
