"""permission, as Claude Code runs it by rn's hook where it would ask the user to approve an act:
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/permission requested`, with the hook's input on
stdin. It runs the code of this folder, whose `command` module says what it takes and gives."""

from __future__ import annotations

import os
import sys

# Python puts this folder first on the import path. The code imports its packages from scripts/,
# this folder's parent, so that folder takes its place.
sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from fault import end

from permission.command import main

if __name__ == "__main__":
    end(lambda: main(sys.argv[1:], sys.stdin.read()))
