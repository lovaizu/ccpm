"""Where pair's code lies, for the cases that run its scripts as python3 runs them."""

from __future__ import annotations

import os

TOP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SCRIPTS = os.path.join(TOP, "plugins", "pair", "domain", "scripts")
