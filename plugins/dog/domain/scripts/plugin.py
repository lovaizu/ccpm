"""Where dog itself lies on this computer, for what a session loads or reads of dog by its path."""

from __future__ import annotations

import os

FOLDER = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
