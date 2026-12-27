from __future__ import annotations

import os
import sys

RN_TESTS = os.path.dirname(os.path.abspath(__file__))
REPOSITORY = os.path.dirname(os.path.dirname(os.path.dirname(RN_TESTS)))
RN_SCRIPTS = os.path.join(REPOSITORY, "plugins", "rn", "domain", "scripts")
for folder in (RN_SCRIPTS, REPOSITORY, RN_TESTS):
    if folder not in sys.path:
        sys.path.insert(0, folder)
