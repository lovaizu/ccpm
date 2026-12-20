"""What every session that pair starts carries so that bell can tell it from the user's own."""

from __future__ import annotations

SETTINGS = '{"env":{"PAIR_SESSION":"1"}}'
"""Claude Code's `--settings` value that sets the variable which bell's hooks/messaging.ts reads."""


def flags() -> tuple[str, str]:
    return "--settings", SETTINGS
