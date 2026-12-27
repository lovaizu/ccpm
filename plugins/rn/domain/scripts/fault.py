from __future__ import annotations

import sys
import traceback
from typing import Callable, NoReturn

Answer = tuple[int, str, str]


class Fault(Exception):
    exit_code: int


class Wrong(Fault):
    exit_code = 1


class Missing(Fault):
    exit_code = 1


class CantRun(Fault):
    exit_code = 2


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except Fault as fault:
        return fault.exit_code, "", f"{script}: {fault}\n"


def end(main: Callable[[], Answer]) -> NoReturn:
    try:
        code, printed, said = main()
    except Exception:  # noqa: BLE001
        code, printed, said = 2, "", traceback.format_exc()
    sys.stdout.write(printed)
    sys.stderr.write(said)
    raise SystemExit(code)
