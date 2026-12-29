from __future__ import annotations

import os
import sys

PACKAGE_PARENT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = PACKAGE_PARENT

from overnight.command import main

if __name__ == "__main__":
    main(sys.argv[1:], os.path.dirname(PACKAGE_PARENT))
