"""How a piece's session runs where dog's own conversation runs outside herdr: as a background
session of Claude Code's, which the user opens in Claude Code's agent view, so that dog needs
nothing beyond Claude Code."""

from __future__ import annotations

import json
import re

from fault import CantRun, Refused
from program import Ran, run

from sessions import checkout
from sessions.launch import Launch
from sessions.register import Piece, Place

WAY = "claude"
_STARTED = re.compile(r"backgrounded · (\w+)")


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


def say(session: Place, word: str) -> bool:
    """The session stopped and woken with the word, as Claude Code gives a word from outside to a
    running background session only as a copy of it, and wakes a stopped one with the options it
    started with."""
    short = session.ids["id"]
    listed = _listed(session.worktree, short)
    if not listed:
        return False
    # Claude Code's list says busy only while a turn runs, and working also once a clear has ended.
    if listed.get("status") == "busy":
        raise Refused(
            f"the session of {session.piece.named} is in a turn, which a stop would cut short:"
            " stop it again once the turn ends."
        )
    _must(session, "stop", short)
    woken = _must(session, "--resume", session.ids["session"], "--bg", "--", word)
    started = _STARTED.match(woken.out)
    if started and started.group(1) != short:
        _stop_and_remove(session, started.group(1))
        raise CantRun(
            f"the session of {session.piece.named} was still ending its turn, so Claude Code"
            " started a copy of it, which sessions removed: stop the session again. Claude Code"
            f" said: {woken.said}"
        )
    return True


def end(session: Place) -> None:
    # A worktree that session ready made has had no session yet, and the user may have deleted the
    # session in agent view.
    short = session.ids.get("id")
    if short and _listed(session.worktree, short):
        _stop_and_remove(session, short)


def remove(place: Place) -> None:
    end(place)
    checkout.remove(place.piece.checkout, place.worktree)


def _listed(worktree: str, short: str) -> dict[str, object]:
    listed = _claude(worktree, "agents", "--json", "--all")
    return next((each for each in json.loads(listed.out) if each.get("id") == short), {})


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
    return run(["claude", *args], cwd=worktree)
