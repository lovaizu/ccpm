from __future__ import annotations

import sys
import traceback
from typing import Callable, NoReturn

Answer = tuple[int, str, str]


class Wrong(Exception):
    pass


class Missing(Exception):
    pass


class CantRun(Exception):
    pass


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except (Wrong, Missing) as wrong:
        return 1, "", f"{script}: {wrong}\n"
    except CantRun as stopped:
        return 2, "", f"{script}: {stopped}\n"


def end(main: Callable[[], Answer]) -> NoReturn:
    try:
        code, printed, said = main()
    except Exception:  # noqa: BLE001
        code, printed, said = 2, "", traceback.format_exc()
    sys.stdout.write(printed)
    sys.stderr.write(said)
    raise SystemExit(code)
