from __future__ import annotations

import os
import sys

SCRIPTS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = SCRIPTS

from overnight.command import main

if __name__ == "__main__":
    main(sys.argv[1:], os.path.dirname(SCRIPTS))
