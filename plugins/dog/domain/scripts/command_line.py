"""What each of dog's scripts takes from outside dog and gives back to whoever ran it, so that a
case gives a double in place of each."""

from __future__ import annotations

import os
import socket
import sys
from collections.abc import Mapping, Sequence
from typing import Callable, NamedTuple, TextIO

from fault import Answer, Refused

_DATA = "CLAUDE_PLUGIN_DATA"


class Outside(NamedTuple):
    environ: Mapping[str, str]
    hostname: str
    github: str
    """Where GitHub serves repositories to git, as https://github.com."""


Main = Callable[[Sequence[str], TextIO, Outside], Answer]


def answer(main: Main) -> None:
    outside = Outside(os.environ, socket.gethostname(), "https://github.com")
    code, printed, said = main(sys.argv[1:], sys.stdin, outside)
    sys.stdout.write(printed)
    sys.stderr.write(said)
    sys.exit(code)


def data_folder(outside: Outside, how_to_run: str) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: {how_to_run}.")
    return data
