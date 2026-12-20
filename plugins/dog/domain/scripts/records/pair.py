"""What dog takes over from pair's data folder on this computer at its first start there: the
private repository's name and the computer's name, so that the user names nothing again, and none
of pair's running sessions, whose rn never got dog's text."""

from __future__ import annotations

import os
import shutil

from records import computer, name
from records.fault import Refused

# Claude Code names a plugin's data folder <plugin>-<marketplace>, so pair's lies beside dog's.
_PAIR = "pair"
# The files of pair's data folder that dog keeps as they were: the private repository's name last,
# so that a takeover that stops halfway goes again at the next start.
_TAKEN = (computer.FILE, name.REPOSITORY)
# Where pair kept a record of each session that it ran on this computer, removed as it stopped one.
_SESSIONS = "sessions"


def take_over(data: str) -> None:
    pairs = _folder_of(data)
    if not os.path.isdir(pairs):
        return
    running = _running(os.path.join(pairs, _SESSIONS))
    if running:
        raise Refused(
            "pair still runs the session of " + ", ".join(running) + " on this computer: have the"
            " user stop pair by /pair:dn in pair's conversation, then start dog again."
        )
    os.makedirs(data, exist_ok=True)
    for file in _TAKEN:
        kept = os.path.join(pairs, file)
        if os.path.isfile(kept):
            shutil.copyfile(kept, os.path.join(data, file))


def _folder_of(data: str) -> str:
    folder, own = os.path.split(os.path.normpath(data))
    return os.path.join(folder, f"{_PAIR}-{own.partition('-')[2]}")


def _running(sessions: str) -> list[str]:
    found = [
        os.path.relpath(os.path.join(top, name), sessions).removesuffix(".json").split(os.sep)
        for top, _, names in os.walk(sessions)
        for name in names
    ]
    return sorted(f"{'/'.join(parts[:2])} {'/'.join(parts[2:])}" for parts in found)
