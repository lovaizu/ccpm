from __future__ import annotations

import os
import sys

PACKAGES_FOLDER = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[0] = PACKAGES_FOLDER

from fault import end
from host import run

from repository.command import main

if __name__ == "__main__":
    end(
        lambda: main(
            sys.argv[1:], os.getcwd(), os.path.dirname(os.path.dirname(PACKAGES_FOLDER)), run
        )
    )
