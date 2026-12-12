"""Decides what each of records' subcommands does with the user's private repository, so that each
record has one writer, holds its form and no secret, and reaches every computer of the user's."""

from __future__ import annotations

import sys
from collections.abc import Sequence

# TODO(rn@ccpm): the subcommands that keep a lesson and a piece's record, and move a piece to the
# ended, each committed at once and sent with the next where it can't be sent.
USAGE = "usage: records guard   (Claude Code's input of PreToolUse on stdin)\n"


def main(argv: Sequence[str]) -> int:
    if list(argv) == ["guard"]:
        # TODO(rn@ccpm): refuse each write into the private repository by any other way than this
        # script.
        return 0
    sys.stderr.write(USAGE)
    return 2
