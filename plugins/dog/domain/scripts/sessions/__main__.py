"""sessions, as dog's orchestrator runs it to ready the worktree of a piece of work and to start,
stop, and end its session, and to make, stop, and remove a mend's worktree, and as Claude Code
runs it by dog's knowledge hook at each compaction and clear of a session:
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/sessions`.
It runs the code of this folder, whose `command` module says what it takes and gives."""

from __future__ import annotations

import os
import sys

# Python puts this folder first on the import path. The code imports its packages from scripts/,
# this folder's parent, so that folder takes its place.
sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from command_line import answer

from sessions.command import main

if __name__ == "__main__":
    answer(main)
