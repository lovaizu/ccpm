"""records, as pair's orchestrator runs it on the user's private repository, and as Claude Code
runs it by pair's guard hook before each tool call that may write:
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/records guard`. It runs the code of this folder,
whose `command` module says what it takes and gives."""

from __future__ import annotations

import os
import socket
import sys

# Python puts this folder first on the import path. The code imports its packages from scripts/,
# this folder's parent, so that folder takes its place.
sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from records.command import Outside, main

if __name__ == "__main__":
    outside = Outside(os.environ, socket.gethostname(), "https://github.com")
    code, printed, said = main(sys.argv[1:], sys.stdin, outside)
    sys.stdout.write(printed)
    sys.stderr.write(said)
    sys.exit(code)
