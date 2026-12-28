from __future__ import annotations

from github import Rate

_LEAST_SECONDS = 300.0
_SHARE_OF_LIMIT_LEFT = 0.1
_POINTS_PER_PULL = 1


def pause_seconds(rate: Rate | None, pulls: int, now_epoch_seconds: float) -> float:
    if rate is None:
        return _LEAST_SECONDS
    till_reset = rate.reset_epoch_seconds - now_epoch_seconds
    pulls_or_one = max(pulls, 1)
    looks_left = rate.remaining * _SHARE_OF_LIMIT_LEFT / (pulls_or_one * _POINTS_PER_PULL)
    paused = till_reset if looks_left <= 1 else till_reset / looks_left
    return max(_LEAST_SECONDS, paused)
