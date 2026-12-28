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
_END_OF_OPTIONS = "--"
_LOOK_FOR_END_SECONDS = 0.25


def made(piece: Piece, data: str) -> Place:
    worktree = checkout.own_worktree(data, piece)
    checkout.add(piece.checkout, piece.branch, worktree)
    return opened(piece, worktree)


def opened(piece: Piece, worktree: str) -> Place:
    return Place(piece, worktree, WAY, {})


def start(launch: Launch) -> Place:
    piece, worktree = launch.place.piece, launch.place.worktree
    ran = _claude(
        worktree, "--bg", "--name", piece.named, *launch.options, _END_OF_OPTIONS, launch.first_word
    )
    started = _STARTED.match(ran.out)
    if ran.code or not started:
        raise CantRun(
            f"Claude Code didn't start the session of {piece.named}: {ran.said.rstrip('.')}."
            f" {launch.advice_on_claudes_startup_question()}"
        )
    short = started.group(1)
    listed = _listed(worktree, short)
    return launch.place._replace(ids={"id": short, "session": str(listed["sessionId"])})


def shown(session: Place) -> Shown | None:
    listed = _listed(session.worktree, session.ids["id"])
    if not listed:
        return None
    status = listed.get("status")
    return Shown(status == "busy", status == "idle")


def say(session: Place, word: str, clock: Clock, deadline_epoch_seconds: float) -> None:
    short = session.ids["id"]
    _must(session, "stop", short)
    while _still_ending(session, short) and clock.epoch_seconds() < deadline_epoch_seconds:
        clock.pause_seconds(_LOOK_FOR_END_SECONDS)
    woken = _must(session, "--resume", session.ids["session"], "--bg", _END_OF_OPTIONS, word)
    started = _STARTED.match(woken.out)
    if started and started.group(1) != short:
        _stop_and_remove(session, started.group(1))
        raise CantRun(
            f"Claude Code still counted the session of {session.piece.named} as running, so it"
            " started a copy in place of waking it, which sessions removed: stop the session again."
            f" Claude Code said: {woken.said}"
        )


def end(session: Place) -> None:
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
    return run(["claude", *args], cwd=worktree if os.path.isdir(worktree) else None)
