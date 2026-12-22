"""What every level of dog's cases shares: the folder of dog's code on the import path, as each
of its commands puts `domain/scripts/` there."""

from __future__ import annotations

import sys

from dog_files import SCRIPTS

sys.path.insert(0, SCRIPTS)
