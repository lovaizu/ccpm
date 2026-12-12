"""The entry by which permission runs as a script."""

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
