from __future__ import annotations

from typing import Callable

Answer = tuple[int, str, str]


class Refused(Exception):
    exit_code = 1


class CantRun(Exception):
    exit_code = 2


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except (Refused, CantRun) as stopped:
        return stopped.exit_code, "", f"{script}: {stopped}\n"
