"""How long the watch pauses between its looks, so that it finds a failure within minutes and
never takes from the user's other use of GitHub, which shares the one rate limit."""

from __future__ import annotations

from watch.github import Rate

# A failure found within minutes, as the user asked: "５分おきぐらいじゃだめなの？"
_LEAST_SECONDS = 300.0
# The share of the limit left that the watch takes till the reset, so that the rest stays for the
# user's other use of GitHub, rn's sessions among it.
_SHARE = 0.1
# What one pull request's look costs of the GraphQL limit at most, as each recorded run of gh's
# pull request list raised what was used by one or by none.
_POINTS_PER_PULL = 1


def pause_seconds(rate: Rate | None, pulls: int, now: float) -> float:
    if rate is None:
        return _LEAST_SECONDS
    till_reset = rate.reset_epoch_seconds - now
    # A look at no pull request costs nothing, and is counted as one so that none divides by none.
    looks_left = rate.remaining * _SHARE / (max(pulls, 1) * _POINTS_PER_PULL)
    paused = till_reset if looks_left <= 1 else till_reset / looks_left
    return max(_LEAST_SECONDS, paused)
