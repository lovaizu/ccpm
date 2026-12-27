from __future__ import annotations

import os
import sys

sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from command_line import answer

from sessions.command import main

if __name__ == "__main__":
    answer(main)
