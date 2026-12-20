"""The time as dog's scripts take it from outside, so that a case gives a clock of its own and
waits no real second."""

from __future__ import annotations

import time
from typing import Callable, NamedTuple


class Clock(NamedTuple):
    now: Callable[[], float]
    """Seconds since the epoch, as GitHub's rate limit gives its reset."""
    pause: Callable[[float], None]


SYSTEM = Clock(time.time, time.sleep)
