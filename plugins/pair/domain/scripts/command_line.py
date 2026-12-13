"""How each of pair's scripts answers whoever ran it, by what it prints, what it says, and its exit
code, with what lies outside pair given to its code, so that a case gives a double in its place."""

from __future__ import annotations

import os
import socket
import sys
from collections.abc import Sequence
from typing import Callable, TextIO

from records.command import Outside

Main = Callable[[Sequence[str], TextIO, Outside], "tuple[int, str, str]"]


def answer(main: Main) -> None:
    outside = Outside(os.environ, socket.gethostname(), "https://github.com")
    code, printed, said = main(sys.argv[1:], sys.stdin, outside)
    sys.stdout.write(printed)
    sys.stderr.write(said)
    sys.exit(code)
