"""What every session that pair starts carries so that it cannot message the user's conversation."""

from __future__ import annotations

SETTINGS = '{"permissions":{"deny":["SendMessage","ListAgents"]}}'
"""Claude Code's `--settings` value that removes both tools, as seen in a run of 2026-12-18."""


def flags() -> tuple[str, str]:
    return "--settings", SETTINGS
