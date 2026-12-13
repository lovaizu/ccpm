"""What every level of pair's cases shares: the folder of pair's code on the import path, as each
of its commands puts `domain/scripts/` there, and this folder, where the cases' helpers lie, as the
type checker finds each there."""

from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
DOMAIN = os.path.join(TOP, "plugins", "pair", "domain", "scripts")
for folder in (DOMAIN, HERE):
    if folder not in sys.path:
        sys.path.insert(0, folder)
