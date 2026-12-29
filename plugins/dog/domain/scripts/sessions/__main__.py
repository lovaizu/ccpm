from __future__ import annotations

import os
import sys

scripts_folder = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = scripts_folder

from command_line import answer

from sessions.command import main

if __name__ == "__main__":
    answer(main)
