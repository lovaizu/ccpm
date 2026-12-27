from __future__ import annotations

import time
from typing import Callable, NamedTuple


class Clock(NamedTuple):
    epoch_seconds: Callable[[], float]
    pause: Callable[[float], None]


SYSTEM = Clock(time.time, time.sleep)
