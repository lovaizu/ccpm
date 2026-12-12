"""How each of rn's commands says what stopped it, so that whoever ran it knows who can clear it."""

from __future__ import annotations

import sys
import traceback
from typing import Callable, NoReturn

Answer = tuple[int, str, str]


class Wrong(Exception):
    """A fault of an input from outside, said so that whoever ran the command can mend it."""


class Missing(Exception):
    """Something outside the work that a command needs, said so that the user can clear it."""


class CantRun(Exception):
    """A step that couldn't run, said so that the command claims nothing it didn't do."""


def answered(script: str, call: Callable[[], Answer]) -> Answer:
    try:
        return call()
    except (Wrong, Missing) as wrong:
        return 1, "", f"{script}: {wrong}\n"
    except CantRun as stopped:
        return 2, "", f"{script}: {stopped}\n"


def end(main: Callable[[], Answer]) -> NoReturn:
    """An error that no fault names counts as a step that couldn't run, as the role that ran the
    command mends only a fault of its input, and a rerun runs no better."""
    try:
        code, printed, said = main()
    except Exception:  # noqa: BLE001 - the entry of each command, where any error ends it.
        code, printed, said = 2, "", traceback.format_exc()
    sys.stdout.write(printed)
    sys.stderr.write(said)
    raise SystemExit(code)
