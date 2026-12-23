"""How a piece's session runs where dog's own conversation runs outside herdr: as a background
session of Claude Code's, which the user opens in Claude Code's agent view, so that dog needs
nothing beyond Claude Code."""

from __future__ import annotations

import json
import os
import re

from clock import Clock
from fault import CantRun
from program import Ran, run

from sessions import checkout
from sessions.launch import Launch
from sessions.register import Piece, Place
from sessions.turn import Shown

WAY = "claude"
_STARTED = re.compile(r"backgrounded · (\w+)")
# Below the 0.6 s or so that an end with work to do takes, but no less, as a look runs `claude`.
_LOOK_FOR_END_SECONDS = 0.25


def made(piece: Piece, data: str) -> Place:
    worktree = checkout.own_worktree(data, piece)
    checkout.add(piece.checkout, piece.branch, worktree)
    return opened(piece, worktree)


def opened(piece: Piece, worktree: str) -> Place:
    return Place(piece, worktree, WAY, {})


def start(launch: Launch) -> Place:
    piece, worktree = launch.place.piece, launch.place.worktree
    # `--` before the word, so that claude takes a word that begins with a dash as the word.
    ran = _claude(worktree, "--bg", "--name", piece.named, *launch.options, "--", launch.word)
    started = _STARTED.match(ran.out)
    if ran.code or not started:
        raise CantRun(
            f"Claude Code didn't start the session of {piece.named}: {ran.said.rstrip('.')}."
            f" {launch.at_a_question()}"
        )
    short = started.group(1)
    listed = _listed(worktree, short)
    return launch.place._replace(ids={"id": short, "session": str(listed["sessionId"])})


def shown(session: Place) -> Shown | None:
    listed = _listed(session.worktree, session.ids["id"])
    if not listed:
        return None
    # By its status, as its state says working also where no turn runs, such as once a clear ended.
    status = listed.get("status")
    return Shown(status == "busy", status == "idle")


def say(session: Place, word: str, clock: Clock, deadline: float) -> None:
    """The session stopped and woken with the word, as Claude Code gives a word from outside to a
    running background session only as a copy of it, and wakes a stopped one with the options it
    started with."""
    short = session.ids["id"]
    _must(session, "stop", short)
    while _still_ending(session, short) and clock.now() < deadline:
        clock.pause(_LOOK_FOR_END_SECONDS)
    woken = _must(session, "--resume", session.ids["session"], "--bg", "--", word)
    started = _STARTED.match(woken.out)
    if started and started.group(1) != short:
        _stop_and_remove(session, started.group(1))
        raise CantRun(
            f"Claude Code still counted the session of {session.piece.named} as running, so it"
            " started a copy in place of waking it, which sessions removed: stop the session again."
            f" Claude Code said: {woken.said}"
        )


def end(session: Place) -> None:
    # A worktree that session ready made has had no session yet, and the user may have deleted the
    # session in agent view.
    short = session.ids.get("id")
    if short and _listed(session.worktree, short):
        _stop_and_remove(session, short)


def remove(place: Place, loss_confirmed: bool) -> None:
    end(place)
    checkout.remove(place.piece.checkout, place.worktree, loss_confirmed)


def _listed(worktree: str, short: str) -> dict[str, object]:
    listed = _claude(worktree, "agents", "--json", "--all")
    return next((each for each in json.loads(listed.out) if each.get("id") == short), {})


def _still_ending(session: Place, short: str) -> bool:
    # By its logs, which Claude Code gives until the session's process has ended, as its list shows
    # the session as stopped from the stop on, while a wake would still start a copy.
    return _claude(session.worktree, "logs", short).code == 0


def _stop_and_remove(session: Place, short: str) -> None:
    _must(session, "stop", short)
    _must(session, "rm", short)


def _must(session: Place, *args: str) -> Ran:
    ran = _claude(session.worktree, *args)
    if ran.code:
        raise CantRun(
            f"claude {args[0]} failed for the session of {session.piece.named}: {ran.said}"
        )
    return ran


def _claude(worktree: str, *args: str) -> Ran:
    # The user may have removed the worktree by hand, and Claude Code lists its sessions anywhere.
    return run(["claude", *args], cwd=worktree if os.path.isdir(worktree) else None)
