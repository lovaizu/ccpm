"""Decides repository's command line: its subcommands, what each takes and prints, and the exit
code by which whoever ran it reads its result."""

from __future__ import annotations

import os
from collections.abc import Callable, Sequence
from datetime import date

from fault import Answer, answered
from host import Host
from place import WorkPlace, named, of_folder

from repository import trial, worktree

USAGE = """\
usage: repository new <slug>
       repository works
       repository trial <work> <round>
"""


def main(argv: Sequence[str], cwd: str, plugin_root: str, host: Host) -> Answer:
    """`repository`'s answer to the arguments, run from `cwd` in the user's repository, each folder
    that it prints absolute."""
    if not argv or argv[0] not in _SUBCOMMANDS or len(argv) - 1 != _SUBCOMMANDS[argv[0]][1]:
        return 2, "", USAGE
    subcommand = _SUBCOMMANDS[argv[0]][0]
    return answered("repository", lambda: subcommand(list(argv[1:]), cwd, plugin_root, host))


def _new(given: list[str], cwd: str, plugin_root: str, host: Host) -> Answer:
    made = worktree.new(WorkPlace(worktree.top(cwd, host), named(date.today(), given[0])))
    return 0, f"{made.folder}\n", ""


def _works(given: list[str], cwd: str, plugin_root: str, host: Host) -> Answer:
    found = worktree.works(cwd, host)
    return 0, "".join(f"{each.folder}\n" for each in found), ""


def _trial(given: list[str], cwd: str, plugin_root: str, host: Host) -> Answer:
    work = of_folder(cwd, given[0])
    return 0, f"{trial.starting_state(work, os.path.join(cwd, given[1]), host)}\n", ""


_Subcommand = Callable[[list[str], str, str, Host], Answer]
_SUBCOMMANDS: dict[str, tuple[_Subcommand, int]] = {
    "new": (_new, 1),
    "works": (_works, 0),
    "trial": (_trial, 2),
}
