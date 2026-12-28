from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
DOMAIN = os.path.join(TOP, "plugins", "rn", "domain", "scripts")
for folder in (DOMAIN, TOP, HERE):
    if folder not in sys.path:
        sys.path.insert(0, folder)
