"""Decides what each of sessions' subcommands does with a piece's session or a mend's worktree on
this computer, and which way runs it: herdr where pair's conversation runs in herdr, and Claude
Code's background sessions where it doesn't, each an Adapter behind start, say, and stop, so that
pair works the same with either."""

from __future__ import annotations

import json
import os
import time
from collections.abc import Sequence
from functools import partial
from typing import Any, Callable, TextIO

from records.command import Outside
from records.fault import CantRun, Refused

from sessions import background, checkout, herdr, mend, notice, register, restart, turn
from sessions.register import Launch, Piece, Session

USAGE = (
    "usage: sessions session start <owner>/<repository> <branch> <checkout>"
    "   (the first word on stdin)\n"
    "       sessions session say <owner>/<repository> <branch>   (the word on stdin)\n"
    "       sessions session restart <owner>/<repository> <branch>\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "       sessions notice wait\n"
    "       sessions notice keep   (Claude Code's input of UserPromptSubmit, Stop, or SessionStart"
    " of a clear on stdin)\n"
    "Each takes pair's data folder in CLAUDE_PLUGIN_DATA.\n"
)
_DATA = "CLAUDE_PLUGIN_DATA"
_WAYS = {herdr.WAY: herdr, background.WAY: background}
# The data folder that Claude Code gives pair where pair's conversation loads it by --plugin-dir,
# as pair@inline. Each piece's session then loads pair by the same folder, so that its hook keeps
# the notices in that same data folder.
_INLINE = "pair-inline"
_PLUGIN = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
)
_WORKTREES = "worktrees"
# How often a wait looks for a notice: far below what the user notices, far above what a look
# costs.
_LOOK_SECONDS = 0.2

Answer = tuple[int, str, str]


def main(argv: Sequence[str], given: TextIO, outside: Outside) -> Answer:
    run = _SUBCOMMANDS.get((*argv[:2], len(argv)))
    if run is None:
        return 2, "", USAGE
    try:
        return run(list(argv[2:]), given, outside)
    except Refused as refused:
        return 1, "", f"sessions: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"sessions: {stopped}\n"


def _start(args: list[str], given: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    repository, branch, folder = args
    if register.read(data, repository, branch):
        raise Refused(
            f"{repository} {branch} has a session on this computer already: give it a word by"
            " session say, or stop it by session stop first."
        )
    piece = Piece(repository, branch, os.path.abspath(folder))
    checkout.check(piece.checkout, repository)
    word = _word(given)
    checkout.prepare(piece.checkout, branch)
    worktree = _own_worktree(data, repository, branch)
    claude = ("--plugin-dir", _PLUGIN) if os.path.basename(data) == _INLINE else ()
    way = herdr if _in_herdr(outside) else background
    try:
        session = way.start(Launch(piece, word, claude, worktree), partial(register.write, data))
    except CantRun:
        register.remove(data, piece)
        raise
    register.write(data, session)
    return 0, session.worktree + "\n", ""


def _say(args: list[str], given: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    if notice.restarting(data, *args):
        raise Refused(
            f"the session of {args[0]} {args[1]} starts anew: give the word once rn's start reaches"
            " it, as the notice of that turn tells."
        )
    _WAYS[session.way].say(session, _word(given))
    return 0, "", ""


def _restart(args: list[str], _: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    restart.restart(data, session, _WAYS[session.way].say)
    return 0, "", ""


def _stop(args: list[str], _: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    unpushed = checkout.unpushed(session.worktree)
    if unpushed:
        raise Refused(
            f"{session.worktree} holds {unpushed}: have the session push all it made, as rn's stop"
            " does, and stop it then."
        )
    _WAYS[session.way].stop(session)
    register.remove(data, session.piece)
    return 0, "", ""


def _make(args: list[str], _: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    repository, failing, branch, folder = args
    own = _own_worktree(data, repository, branch)
    made = mend.make(
        data, Piece(repository, branch, os.path.abspath(folder)), failing, own, _in_herdr(outside)
    )
    return 0, made + "\n", ""


def _remove(args: list[str], _: TextIO, outside: Outside) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


def _wait(_: list[str], __: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    taken = notice.take(data)
    while not taken:
        time.sleep(_LOOK_SECONDS)
        taken = notice.take(data)
    return 0, "".join(json.dumps(each) + "\n" for each in taken), ""


def _keep(_: list[str], given: TextIO, outside: Outside) -> Answer:
    data = _data(outside)
    hook: dict[str, Any] = json.loads(given.read())
    event, source = hook.get("hook_event_name"), hook.get("source")
    told = _HOOKS.get((event, source))
    if told is None:
        named = event if source is None else f"{event} of a {source}"
        raise CantRun(
            "notice keep takes Claude Code's input of UserPromptSubmit, Stop, or SessionStart of a"
            f" clear, not {named}: run it by pair's notice hook alone."
        )
    session = register.find(data, hook["cwd"])
    if session is None:
        return 0, "", ""
    return told(data, session, hook, outside)


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run sessions with pair's data folder in it.")
    return data


def _own_worktree(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _WORKTREES, *repository.split("/"), *branch.split("/"))


def _in_herdr(outside: Outside) -> bool:
    return outside.environ.get("HERDR_ENV") == "1"


def _session(data: str, args: list[str]) -> Session:
    session = register.read(data, *args)
    if session is None:
        raise Refused(
            f"no session of {args[0]} {args[1]} runs on this computer: start it by session start."
        )
    return session


def _word(given: TextIO) -> str:
    word = given.read().strip()
    if not word:
        raise Refused("the word on stdin is empty: give it in a here-document, as <<'EOF'.")
    return word


# Each event of Claude Code's that the notice hook takes, by its name and, for a new conversation,
# what started it.
_HOOKS: dict[tuple[object, ...], Callable[[str, Session, Any, Outside], Answer]] = {
    ("UserPromptSubmit", None): turn.started,
    ("Stop", None): turn.ended,
    ("SessionStart", "clear"): turn.cleared,
}

_SUBCOMMANDS: dict[tuple[object, ...], Callable[[list[str], TextIO, Outside], Answer]] = {
    ("session", "start", 5): _start,
    ("session", "say", 4): _say,
    ("session", "restart", 4): _restart,
    ("session", "stop", 4): _stop,
    ("mend", "make", 6): _make,
    ("mend", "remove", 4): _remove,
    ("notice", "wait", 2): _wait,
    ("notice", "keep", 2): _keep,
}
