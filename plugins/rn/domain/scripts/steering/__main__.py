from __future__ import annotations

import os
import sys

PACKAGES_FOLDER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = PACKAGES_FOLDER

from fault import end
from host import run

from steering.command import main

if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(PACKAGES_FOLDER))
    end(lambda: main(sys.argv[1:], os.getcwd(), root, sys.stdin.read, run))
