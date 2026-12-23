"""The command line of sessions: each subcommand's arguments, what it prints, and in which order it
checks, acts, and keeps what it did."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from functools import partial
from typing import Any, Callable, TextIO

from clock import SYSTEM, Clock
from command_line import Outside, data_folder
from fault import Answer, CantRun, Refused, answered
from records import pieces

from sessions import checkout, clearing, ending, launch, mend, register, ways
from sessions.launch import Given
from sessions.register import KEPT, SESSIONS, Piece, Place

USAGE = (
    "usage: sessions session check <owner>/<repository> <branch> <checkout>\n"
    "       sessions session ready <owner>/<repository> <branch> <checkout>\n"
    "       sessions session start <owner>/<repository> <branch> <checkout>\n"
    "                                    (on stdin, the piece's text, for a piece whose session\n"
    "                                    never started, its request, and any options of claude's,\n"
    "                                    as JSON)\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions session end <owner>/<repository> <branch> <checkout> [loss-confirmed]\n"
    "                                    (once its pull request is merged or closed, or the\n"
    "                                    user has it removed: its session, its worktree, its\n"
    "                                    branch here and on GitHub, and the same of its mend.\n"
    "                                    Where work would be lost, it removes nothing and\n"
    "                                    names that work, until loss-confirmed says that the\n"
    "                                    user let it go)\n"
    "       sessions session renew   (Claude Code's input of SessionStart on stdin)\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "                                    (the mend's branch named <failing branch>-ci)\n"
    "       sessions mend stop <owner>/<repository> <mend's branch>   (its pull request open)\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "Each takes dog's data folder in CLAUDE_PLUGIN_DATA.\n"
)

_LOSS_CONFIRMED = "loss-confirmed"

_Run = Callable[[list[str], TextIO, Outside, Clock], Answer]


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    return answered("sessions", partial(run, list(argv[2:]), given, outside, clock))


def _check(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    _refuse_unstartable(_data(outside), _piece(args))
    return 0, "", ""


def _ready(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args)
    _refuse_unstartable(data, piece)
    kept = register.read(data, piece.repository, piece.branch, KEPT)
    if kept is None:
        kept = _readied(data, outside, piece)
        register.write(data, kept, KEPT)
    else:
        checkout.bring_up_worktree(piece.checkout, kept.worktree, piece.branch)
    return 0, kept.worktree + "\n", ""


def _readied(data: str, outside: Outside, piece: Piece) -> Place:
    way = ways.here(outside)
    held = checkout.worktree_holding(piece.checkout, piece.branch)
    if held is not None:
        checkout.bring_up_worktree(piece.checkout, held, piece.branch)
        return way.opened(piece, held)
    checkout.bring_up_branch(piece.checkout, piece.branch)
    return way.made(piece, data)


def _start(args: list[str], given: TextIO, outside: Outside, _: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args)
    start = launch.given_in(given.read())
    _refuse_unstartable(data, piece)
    pieces.check_runs_here(outside, piece.repository, piece.branch)
    kept = register.read(data, piece.repository, piece.branch, KEPT)
    if kept is None:
        raise Refused(
            f"{piece.named} has no worktree on this computer to start in: make it by session ready"
            " first."
        )
    # The checkout as this start names it, so that each later step uses the clone that the user has
    # now.
    place = kept._replace(piece=piece)
    try:
        checkout.bring_up_worktree(piece.checkout, place.worktree, piece.branch)
        session = ways.of(place).start(launch.of(place, start, data))
    except CantRun as failed:
        raise CantRun(_taken_back(outside, piece, start, failed)) from None
    register.write(data, session, SESSIONS)
    register.remove(data, piece, KEPT)
    return 0, session.worktree + "\n", ""


def _taken_back(outside: Outside, piece: Piece, start: Given, failed: CantRun) -> str:
    """So that no record holds the piece on a computer where no session runs it."""
    said = str(failed).rstrip(".")
    # A request goes only to a piece whose session never started, whose record the take before
    # this start made.
    take_back = pieces.stop if start.request is None else pieces.forget
    try:
        take_back(outside, piece.repository, piece.branch)
    except (Refused, CantRun) as kept:
        return (
            f"{said}. dog's records still hold {piece.named} on this computer, where no session"
            f" runs it, as taking it back failed: {kept}"
        )
    return (
        f"{said}. dog's records no longer hold {piece.named} on this computer: take it again by"
        " records piece take before its session starts again."
    )


def _stop(args: list[str], _: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    repository, branch = args
    session = register.read(data, repository, branch, SESSIONS)
    if session is None:
        raise Refused(
            f"no session of {repository} {branch} runs on this computer: start it by session start."
        )
    ending.leave_whole_on_github(session, clock)
    ways.of(session).end(session)
    register.write(data, session, KEPT)
    register.remove(data, session.piece, SESSIONS)
    return 0, "", ""


def _end(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args[:3])
    confirmed = args[3:]
    if confirmed not in ([], [_LOSS_CONFIRMED]):
        raise Refused(
            f"{confirmed[0]!r} isn't {_LOSS_CONFIRMED}, the one word that session end takes after"
            " the checkout, once the user confirmed that the work it named may be lost."
        )
    checkout.check(piece.checkout, piece.repository)
    clearing.clear(data, piece, loss_confirmed=bool(confirmed))
    return 0, "", ""


def _renew(_: list[str], given: TextIO, outside: Outside, __: Clock) -> Answer:
    hook: dict[str, Any] = json.loads(given.read())
    session = register.session_at(_data(outside), hook["cwd"])
    if session is None:
        return 0, "", ""
    piece = session.piece
    renewed = {
        "hookEventName": "SessionStart",
        "additionalContext": pieces.text_of(outside, piece.repository, piece.branch),
    }
    return 0, json.dumps({"hookSpecificOutput": renewed}) + "\n", ""


def _make_mend(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    repository, failing, branch, folder = args
    made = mend.make(
        _data(outside), _piece([repository, branch, folder]), failing, ways.in_herdr(outside)
    )
    return 0, made + "\n", ""


def _stop_mend(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    mend.stop_open(_data(outside), *args)
    return 0, "", ""


def _remove_mend(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


def _data(outside: Outside) -> str:
    return data_folder(outside, "run sessions with dog's data folder in it")


def _piece(args: list[str]) -> Piece:
    repository, branch, folder = args
    return Piece(repository, branch, os.path.abspath(folder))


def _refuse_unstartable(data: str, piece: Piece) -> None:
    if register.read(data, piece.repository, piece.branch, SESSIONS):
        raise Refused(
            f"{piece.named} has a session on this computer already: stop it by session stop first."
        )
    checkout.check(piece.checkout, piece.repository)


# By a subcommand's two words and how many arguments it's run with, its words among them.
_SUBCOMMANDS: dict[tuple[object, ...], _Run] = {
    ("session", "check", 5): _check,
    ("session", "ready", 5): _ready,
    ("session", "start", 5): _start,
    ("session", "stop", 4): _stop,
    ("session", "end", 5): _end,
    ("session", "end", 6): _end,
    ("session", "renew", 2): _renew,
    ("mend", "make", 6): _make_mend,
    ("mend", "stop", 4): _stop_mend,
    ("mend", "remove", 4): _remove_mend,
}
