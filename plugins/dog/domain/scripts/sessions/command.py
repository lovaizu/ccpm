"""Decides what each of sessions' subcommands does with a piece's session or a mend's worktree on
this computer, and which way runs it: herdr where dog's conversation runs in herdr, and Claude
Code's background sessions where it doesn't, each an Adapter behind start, resume, say, end, and
stop, so that dog works the same with either."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any, Callable, NamedTuple, TextIO

from clock import SYSTEM, Clock
from records.command import Answer, Outside, check_runs_here, take_back, text_of
from records.fault import CantRun, Refused

from sessions import background, checkout, clearing, ending, herdr, mend, register
from sessions.register import Launch, Piece, Session

USAGE = (
    "usage: sessions session check <owner>/<repository> <branch> <checkout>\n"
    "       sessions session ready <owner>/<repository> <branch> <checkout>\n"
    "       sessions session start <owner>/<repository> <branch> <checkout>\n"
    "                                    (on stdin, the piece's text, for a piece whose session\n"
    "                                    never started, its request, and any options of claude's,\n"
    "                                    as JSON)\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions session end <owner>/<repository> <branch> <checkout> [session] [worktree]\n"
    "                                    [branch]   (once the piece ended, the parts that go)\n"
    "       sessions session renew   (Claude Code's input of SessionStart on stdin)\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "       sessions mend stop <owner>/<repository> <mend's branch>   (its pull request open)\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "Each takes dog's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_WAYS = {herdr.WAY: herdr, background.WAY: background}
_ENDS = {name: clearing.Way(way.end, way.stop) for name, way in _WAYS.items()}
_START = "/rn:up"
# The data folder that Claude Code gives dog where dog's conversation loads it by --plugin-dir,
# as dog@inline. Each piece's session then loads dog by the same folder, so that its hooks read
# that same data folder.
_INLINE = "dog-inline"
_PLUGIN = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
)
_WORKTREES = "worktrees"
_GIVEN_FORM = (
    'must be a JSON object such as {"text": "<what records piece text prints>", "request": "<the'
    ' issue\'s URL and what the user said of it>", "options": ["--model", "opus"]}, with request'
    " only for a piece whose session never started, and options, claude's arguments, only where it"
    " starts with any."
)

_Run = Callable[[list[str], TextIO, Outside, Clock], Answer]


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    try:
        return run(list(argv[2:]), given, outside, clock)
    except Refused as refused:
        return 1, "", f"sessions: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"sessions: {stopped}\n"


def _check(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    _startable(_data(outside), _piece(args))
    return 0, "", ""


def _ready(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args)
    _startable(data, piece)
    kept = register.read(data, piece.repository, piece.branch, register.KEPT)
    if kept is None:
        kept = _readied(data, outside, piece)
        register.write(data, kept, register.KEPT)
    else:
        checkout.prepare_kept(piece.checkout, kept.worktree, piece.branch)
    return 0, kept.worktree + "\n", ""


def _readied(data: str, outside: Outside, piece: Piece) -> Session:
    """A worktree with no session in it, kept as a stop keeps one, so that the orchestrator sets
    up the repository's environment in it before rn starts there, and the start goes on in it."""
    held = checkout.held(piece.checkout, piece.branch)
    if held is not None:
        checkout.prepare_kept(piece.checkout, held, piece.branch)
        if _in_herdr(outside):
            return herdr.opened(piece, held)
        return Session(piece, held, background.WAY, {})
    checkout.prepare(piece.checkout, piece.branch)
    if _in_herdr(outside):
        return herdr.worktree(piece)
    worktree = _own_worktree(data, piece.repository, piece.branch)
    checkout.add(piece.checkout, piece.branch, worktree)
    return Session(piece, worktree, background.WAY, {})


class _Given(NamedTuple):
    text: str
    request: str | None
    """None for a piece that goes on where it stood, which rn takes from the records on its
    branch."""
    options: tuple[str, ...]


def _start(args: list[str], given: TextIO, outside: Outside, _: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args)
    start = _given(given.read())
    _startable(data, piece)
    check_runs_here(outside, piece.repository, piece.branch)
    kept = register.read(data, piece.repository, piece.branch, register.KEPT)
    try:
        session = _started(data, outside, piece, start, kept)
    except CantRun as failed:
        raise CantRun(_taken_back(outside, piece, start, failed)) from None
    register.write(data, session)
    register.remove(data, piece, register.KEPT)
    return 0, session.worktree + "\n", ""


def _started(
    data: str, outside: Outside, piece: Piece, start: _Given, kept: Session | None
) -> Session:
    """The session in the worktree that a stop kept here or session ready made, by the way that
    made it, as the worktree holds what the user left in it beside the branch, or the environment
    set up in it; else in a new worktree."""
    word = _first_word(start)
    claude = (*_claude(data), *start.options)
    if kept is not None:
        checkout.prepare_kept(piece.checkout, kept.worktree, piece.branch)
        return _WAYS[kept.way].resume(Launch(piece, word, claude, kept.worktree))
    checkout.prepare(piece.checkout, piece.branch)
    worktree = _own_worktree(data, piece.repository, piece.branch)
    way = herdr if _in_herdr(outside) else background
    return way.start(Launch(piece, word, claude, worktree))


def _taken_back(outside: Outside, piece: Piece, start: _Given, failed: CantRun) -> str:
    said = str(failed).rstrip(".")
    try:
        # A request goes only to a piece whose session never started, whose record the take
        # before this start made.
        take_back(outside, piece.repository, piece.branch, start.request is not None)
    except (Refused, CantRun) as kept:
        return (
            f"{said}. dog's records still hold {piece.named} on this computer, where no session"
            f" runs it, as taking it back failed: {kept}"
        )
    return (
        f"{said}. dog's records no longer hold {piece.named} on this computer: take it again by"
        " records piece take before its session starts again."
    )


def _given(read: str) -> _Given:
    try:
        held = json.loads(read)
    except ValueError as error:
        raise Refused(f"the start isn't JSON: {error}. It {_GIVEN_FORM}") from None
    in_form = (
        isinstance(held, dict)
        and set(held) <= {"text", "request", "options"}
        and _is_said(held.get("text"))
        and ("request" not in held or _is_said(held["request"]))
        and _is_arguments(held.get("options", []))
    )
    if not in_form:
        raise Refused(f"the start {_GIVEN_FORM}")
    request = held["request"].strip() if "request" in held else None
    return _Given(held["text"], request, tuple(held.get("options", [])))


def _is_said(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def _is_arguments(held: object) -> bool:
    return isinstance(held, list) and all(isinstance(each, str) for each in held)


def _first_word(start: _Given) -> str:
    """rn's start, which takes the request, or nothing where rn goes on with the run that the
    worktree's records hold, then the piece's text."""
    opening = f"{_START} {start.request}" if start.request else _START
    return f"{opening}\n\n{start.text}"


def _stop(args: list[str], _: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    way = _WAYS[session.way]
    ending.ended(session, way.say, clock)
    way.end(session)
    register.write(data, session, register.KEPT)
    register.remove(data, session.piece)
    return 0, "", ""


def _end(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    piece = _piece(args[:3])
    parts = _parts(args[3:])
    checkout.check(piece.checkout, piece.repository)
    clearing.clear(data, piece, parts, _ENDS)
    return 0, "", ""


def _parts(named: list[str]) -> set[str]:
    if not set(named) <= set(clearing.PARTS) or len(set(named)) < len(named):
        raise Refused(
            f"{' '.join(named)!r} isn't a list of the parts of a piece that go, each of session,"
            " worktree, and branch at most once, such as session worktree branch at its merge."
        )
    return set(named)


def _renew(_: list[str], given: TextIO, outside: Outside, __: Clock) -> Answer:
    hook: dict[str, Any] = json.loads(given.read())
    session = register.find(_data(outside), hook["cwd"])
    if session is None:
        return 0, "", ""
    piece = session.piece
    renewed = {
        "hookEventName": "SessionStart",
        "additionalContext": text_of(outside, piece.repository, piece.branch),
    }
    return 0, json.dumps({"hookSpecificOutput": renewed}) + "\n", ""


def _make(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    data = _data(outside)
    repository, failing, branch, folder = args
    own = _own_worktree(data, repository, branch)
    made = mend.make(
        data, Piece(repository, branch, os.path.abspath(folder)), failing, own, _in_herdr(outside)
    )
    return 0, made + "\n", ""


def _remove(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


def _stop_mend(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    mend.stop_open(_data(outside), *args)
    return 0, "", ""


def _piece(args: list[str]) -> Piece:
    repository, branch, folder = args
    return Piece(repository, branch, os.path.abspath(folder))


def _startable(data: str, piece: Piece) -> None:
    if register.read(data, piece.repository, piece.branch):
        raise Refused(
            f"{piece.named} has a session on this computer already: stop it by session stop first."
        )
    checkout.check(piece.checkout, piece.repository)


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run sessions with dog's data folder in it.")
    return data


def _own_worktree(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _WORKTREES, *repository.split("/"), *branch.split("/"))


def _claude(data: str) -> tuple[str, ...]:
    return ("--plugin-dir", _PLUGIN) if os.path.basename(data) == _INLINE else ()


def _in_herdr(outside: Outside) -> bool:
    return outside.environ.get("HERDR_ENV") == "1"


def _session(data: str, args: list[str]) -> Session:
    session = register.read(data, *args)
    if session is None:
        raise Refused(
            f"no session of {args[0]} {args[1]} runs on this computer: start it by session start."
        )
    return session


_SUBCOMMANDS: dict[tuple[object, ...], _Run] = {
    ("session", "check", 5): _check,
    ("session", "ready", 5): _ready,
    ("session", "start", 5): _start,
    ("session", "stop", 4): _stop,
    **{("session", "end", 5 + count): _end for count in range(len(clearing.PARTS) + 1)},
    ("session", "renew", 2): _renew,
    ("mend", "make", 6): _make,
    ("mend", "stop", 4): _stop_mend,
    ("mend", "remove", 4): _remove,
}
