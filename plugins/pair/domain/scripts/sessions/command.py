"""Decides how a piece's session runs on this computer, with herdr where the user has it and with
Claude Code alone where they don't, so that pair works the same with either."""

from __future__ import annotations

import sys
from collections.abc import Sequence

# TODO(rn@ccpm): the subcommands that start and stop a piece's session with its worktree, and give
# it each word as its user's own input.
USAGE = "usage: sessions notice   (Claude Code's input of UserPromptSubmit or Stop on stdin)\n"


def main(argv: Sequence[str]) -> int:
    if list(argv) == ["notice"]:
        # TODO(rn@ccpm): keep each turn's start and end in a piece's session on the computer, and
        # wake pair's conversation by it.
        return 0
    sys.stderr.write(USAGE)
    return 2
