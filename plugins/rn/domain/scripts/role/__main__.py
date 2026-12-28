from __future__ import annotations

import os
import sys

PACKAGES_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = PACKAGES_ROOT

from fault import end

from role.command import main

if __name__ == "__main__":
    root = os.path.dirname(os.path.dirname(PACKAGES_ROOT))
    end(lambda: main(sys.argv[1:], sys.stdin.read(), root))
