"""Decides what each of sessions' subcommands does with a piece's session or a mend's worktree on
this computer, and which way runs it: herdr where pair's conversation runs in herdr, and Claude
Code's background sessions where it doesn't, each an Adapter behind start, say, and stop, so that
pair works the same with either."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from collections.abc import Sequence
from functools import partial
from typing import Any, Callable, TextIO

import words
from points import store
from points.store import PieceRef
from records.command import SYSTEM, Answer, Clock, Outside
from records.fault import CantRun, Refused

from sessions import (
    background,
    becoming,
    checkout,
    glance,
    herdr,
    isolation,
    last_turn,
    ledger,
    mend,
    notice,
    notice_agent,
    point_input,
    register,
    restart,
    role,
    single,
    turn,
    waiting,
)
from sessions.register import Launch, Piece, Session

USAGE = (
    "usage: sessions session start <owner>/<repository> <branch> <checkout>"
    "   (the first word on stdin)\n"
    "       sessions session say <owner>/<repository> <branch> [--answers <point id>]   (the word"
    " on stdin)\n"
    "       sessions session glance\n"
    "       sessions session restart <owner>/<repository> <branch>   (apart, at once)\n"
    "       sessions session restarting <owner>/<repository> <branch>   (run by session restart)\n"
    "       sessions role start ci-agent|evaluator <folder> <owner>/<repository> <branch>"
    "   (the word on stdin)\n"
    "       sessions role stop <session>   (once its result has come)\n"
    "       sessions session stop <owner>/<repository> <branch>\n"
    "       sessions mend make <owner>/<repository> <failing branch> <mend's branch> <checkout>\n"
    "       sessions mend remove <owner>/<repository> <mend's branch>   (once the mend is merged)\n"
    "       sessions notice wait\n"
    "       sessions notice reopen\n"
    "       sessions notice list\n"
    "       sessions notice settle <id>   (the reason on stdin)\n"
    "       sessions notice raise <id>   (the point's JSON on stdin)\n"
    "       sessions notice raise-open <id>...\n"
    "       sessions notice trouble   (the text on stdin)\n"
    "       sessions notice settled [--since <epoch ns>]\n"
    "       sessions notice-agent give <folder>   (the notices' lines on stdin, as the word with\n"
    "         pair's folder and the data folder before them)\n"
    "       sessions notice-agent turn\n"
    "       sessions notice-agent stop\n"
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
# The script itself, which a restart runs apart from the call.
_MAIN = os.path.dirname(os.path.abspath(__file__))
# How often a wait looks for a notice: far below what the user notices, far above what a look
# costs.
_LOOK_SECONDS = 0.2


class _Usage(Exception):
    pass


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    arities, run = _SUBCOMMANDS.get(tuple(argv[:2]), (range(0), None))
    if run is None or len(argv) not in arities:
        return 2, "", USAGE
    try:
        return run(list(argv[2:]), given, outside, clock)
    except _Usage:
        return 2, "", USAGE
    except Refused as refused:
        return 1, "", f"sessions: {refused}\n"
    except CantRun as stopped:
        return 2, "", f"sessions: {stopped}\n"


def _ns(clock: Clock) -> int:
    return int(clock.now() * 1e9)


def _start(args: list[str], given: TextIO, outside: Outside, _clock: Clock) -> Answer:
    data = _data(outside)
    repository, branch, folder = args
    piece = Piece(repository, branch, os.path.abspath(folder))
    if register.read(data, repository, branch):
        raise Refused(
            f"{piece.named} has a session on this computer already: give it a word by session say,"
            " or stop it by session stop first."
        )
    checkout.check(piece.checkout, repository)
    word = _word(given)
    checkout.prepare(piece.checkout, branch)
    worktree = _own_worktree(data, repository, branch)
    claude = _claude(data)
    way = herdr if _in_herdr(outside) else background
    try:
        session = way.start(Launch(piece, word, claude, worktree), partial(register.write, data))
    except CantRun:
        register.remove(data, piece)
        raise
    register.write(data, session)
    return 0, session.worktree + "\n", ""


def _say(args: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    answered = _answered(args)
    session = _session(data, args[:2])
    if notice.restarting(data, *args[:2]):
        raise Refused(
            f"the session of {session.piece.named} starts anew: give the word once rn's start"
            " reaches it, as the notice of that turn tells."
        )
    if answered:
        store.held(data, answered, {"repository": args[0], "branch": args[1]})
    _WAYS[session.way].say(session, _word(given))
    if answered:
        store.close(data, answered, {"repository": args[0], "branch": args[1]}, _ns(clock))
    return 0, "", ""


def _answered(args: list[str]) -> str | None:
    if len(args) == 2:
        return None
    if args[2] != "--answers":
        raise _Usage
    return args[3]


def _restart(args: list[str], _: TextIO, outside: Outside, _clock: Clock) -> Answer:
    """The restart run apart from the call, so that its end wakes no one: pair hears of the
    session's next turn, or of what stopped the restart, by a notice."""
    data = _data(outside)
    session = _session(data, args)
    argv = [sys.executable, _MAIN, "session", "restarting", *args]
    subprocess.Popen(
        argv,
        env={**os.environ, **outside.environ},
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    )
    return 0, f"restarting: {session.piece.named}\n", ""


def _restarting(args: list[str], _: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    session = _session(data, args)
    try:
        restart.restart(data, session, _WAYS[session.way].say, _ns(clock))
    except restart.Told:
        raise
    except (CantRun, Refused) as stopped:
        told = {
            "repository": args[0],
            "branch": args[1],
            "turn": "restart",
            "trouble": str(stopped),
        }
        now_ns = _ns(clock)
        ledger.keep(data, told, now_ns)
        last_turn.record(data, args[0], args[1], now_ns)
        raise
    return 0, "", ""


def _stop(args: list[str], _: TextIO, outside: Outside, _clock: Clock) -> Answer:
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


def _glance(_: list[str], __: TextIO, outside: Outside, clock: Clock) -> Answer:
    return 0, _json_lines([each._asdict() for each in glance.lines(_data(outside), _ns(clock))]), ""


def _role_start(args: list[str], given: TextIO, outside: Outside, _clock: Clock) -> Answer:
    data = _data(outside)
    piece: PieceRef = {"repository": args[2], "branch": args[3]}
    what = role.Start(args[0], os.path.abspath(args[1]), piece)
    session = role.start(data, what, _word(given), _claude(data))
    return 0, session + "\n", ""


def _role_stop(args: list[str], _: TextIO, outside: Outside, _clock: Clock) -> Answer:
    role.stop(_data(outside), args[0])
    return 0, "", ""


def _agent_give(args: list[str], given: TextIO, outside: Outside, _clock: Clock) -> Answer:
    data = _data(outside)
    # The notice agent's Bash holds no CLAUDE_PLUGIN_DATA, which Claude Code gives to hooks alone,
    # so each word names the two folders its scripts need.
    word = f"pair's folder: {_PLUGIN}\ndata folder: {data}\n{_word(given)}"
    way = notice_agent.give(data, os.path.abspath(args[0]), word, _claude(data))
    return 0, f"{way}\n", ""


def _agent_turn(_: list[str], __: TextIO, outside: Outside, ___: Clock) -> Answer:
    return 0, json.dumps(notice_agent.turn(_data(outside))) + "\n", ""


def _agent_stop(_: list[str], __: TextIO, outside: Outside, ___: Clock) -> Answer:
    notice_agent.stop(_data(outside))
    return 0, "", ""


def _make(args: list[str], _: TextIO, outside: Outside, _clock: Clock) -> Answer:
    data = _data(outside)
    repository, failing, branch, folder = args
    own = _own_worktree(data, repository, branch)
    made = mend.make(
        data, Piece(repository, branch, os.path.abspath(folder)), failing, own, _in_herdr(outside)
    )
    return 0, made + "\n", ""


def _remove(args: list[str], _: TextIO, outside: Outside, _clock: Clock) -> Answer:
    mend.remove_merged(_data(outside), *args)
    return 0, "", ""


def _wait(_: list[str], __: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    with single.held(data, "wait"):
        waiting.put_away_notices(data, _ns(clock))
        handed = ledger.hand(data)
        while not handed:
            clock.pause(_LOOK_SECONDS)
            handed = ledger.hand(data)
    return 0, _json_lines(handed), ""


def _reopen(_: list[str], __: TextIO, outside: Outside, ___: Clock) -> Answer:
    return 0, f"{ledger.reopen(_data(outside))}\n", ""


def _list(_: list[str], __: TextIO, outside: Outside, ___: Clock) -> Answer:
    return 0, _json_lines(ledger.open_ones(_data(outside))), ""


def _settle(args: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    ledger.settle(_data(outside), args[0], given.read(), _ns(clock))
    return 0, "", ""


def _raise(args: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    point = point_input.read(given.read())
    made = becoming.raise_agents_point(_data(outside), args[0], point, _ns(clock))
    return 0, made + "\n", ""


def _raise_open(args: list[str], _: TextIO, outside: Outside, clock: Clock) -> Answer:
    made = becoming.raise_as_came(
        _data(outside), args, _ns(clock), words.language_of(outside.environ)
    )
    return 0, "".join(each + "\n" for each in made), ""


def _trouble(_: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    text = given.read().strip()
    if not text:
        raise Refused("the trouble's text on stdin is empty: give it in a here-document.")
    return 0, becoming.raise_trouble(_data(outside), text, _ns(clock)) + "\n", ""


def _settled(args: list[str], _: TextIO, outside: Outside, __: Clock) -> Answer:
    if args and args[0] != "--since":
        raise _Usage
    since = None
    if args:
        if len(args) != 2 or not args[1].isdigit():
            raise Refused("--since takes the nanoseconds as digits: give it as --since 200.")
        since = int(args[1])
    return 0, _json_lines(ledger.settled(_data(outside), since)), ""


def _keep(_: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    data = _data(outside)
    try:
        hook: dict[str, Any] = json.loads(given.read())
    except json.JSONDecodeError as bad:
        raise Refused(
            "notice keep takes Claude Code's hook input as JSON on stdin, which what was given"
            f" isn't ({bad})."
        ) from bad
    event, source = hook.get("hook_event_name"), hook.get("source")
    told = _HOOKS.get((event, source))
    if told is None:
        named = event if source is None else f"{event} of a {source}"
        raise CantRun(
            "notice keep takes Claude Code's input of UserPromptSubmit, Stop, or SessionStart of a"
            f" clear, not {named}: run it by pair's notice hook alone."
        )
    if notice_agent.is_agent(data, hook):
        if event == "Stop":
            notice_agent.ended(data, hook)
        return 0, "", ""
    if role.is_role(data, hook):
        if event == "Stop":
            role.ended(data, hook, _ns(clock))
        return 0, "", ""
    session = register.find(data, hook["cwd"])
    if session is None:
        return 0, "", ""
    return told(data, session, hook, outside, _ns(clock))


def _json_lines(each: Sequence[Any]) -> str:
    return "".join(json.dumps(one) + "\n" for one in each)


def _data(outside: Outside) -> str:
    data = outside.environ.get(_DATA)
    if not data:
        raise Refused(f"{_DATA} isn't set: run sessions with pair's data folder in it.")
    return data


def _own_worktree(data: str, repository: str, branch: str) -> str:
    return os.path.join(data, _WORKTREES, *repository.split("/"), *branch.split("/"))


def _claude(data: str) -> tuple[str, ...]:
    pair = ("--plugin-dir", _PLUGIN) if os.path.basename(data) == _INLINE else ()
    return (*isolation.flags(), *pair)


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
_HOOKS: dict[tuple[object, ...], Callable[[str, Session, Any, Outside, int], Answer]] = {
    ("UserPromptSubmit", None): turn.started,
    ("Stop", None): turn.ended,
    ("SessionStart", "clear"): turn.cleared,
}

Handler = Callable[[list[str], TextIO, Outside, Clock], Answer]

# Each subcommand by its noun and verb, with the numbers of words that a call of it has in all.
_SUBCOMMANDS: dict[tuple[str, ...], tuple[range, Handler]] = {
    ("session", "start"): (range(5, 6), _start),
    ("session", "say"): (range(4, 7, 2), _say),
    ("session", "restart"): (range(4, 5), _restart),
    ("session", "restarting"): (range(4, 5), _restarting),
    ("session", "stop"): (range(4, 5), _stop),
    ("session", "glance"): (range(2, 3), _glance),
    ("role", "start"): (range(6, 7), _role_start),
    ("role", "stop"): (range(3, 4), _role_stop),
    ("notice-agent", "give"): (range(3, 4), _agent_give),
    ("notice-agent", "turn"): (range(2, 3), _agent_turn),
    ("notice-agent", "stop"): (range(2, 3), _agent_stop),
    ("mend", "make"): (range(6, 7), _make),
    ("mend", "remove"): (range(4, 5), _remove),
    ("notice", "wait"): (range(2, 3), _wait),
    ("notice", "keep"): (range(2, 3), _keep),
    ("notice", "reopen"): (range(2, 3), _reopen),
    ("notice", "list"): (range(2, 3), _list),
    ("notice", "settle"): (range(3, 4), _settle),
    ("notice", "raise"): (range(3, 4), _raise),
    ("notice", "raise-open"): (range(3, sys.maxsize), _raise_open),
    ("notice", "trouble"): (range(2, 3), _trouble),
    ("notice", "settled"): (range(2, 5, 2), _settled),
}
