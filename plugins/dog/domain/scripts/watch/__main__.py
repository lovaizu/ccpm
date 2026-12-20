"""watch, as dog's orchestrator runs it while its conversation runs, to watch the pull requests of
the pieces on this computer and of their mends:
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/watch pulls`. It runs the code of this folder, whose
`command` module says what it takes and gives."""

from __future__ import annotations

import os
import sys

# Python puts this folder first on the import path. The code imports its packages from scripts/,
# this folder's parent, so that folder takes its place.
sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from command_line import answer

from watch.command import main

if __name__ == "__main__":
    answer(main)
