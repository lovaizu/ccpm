"""How a role of pair's, the CI agent or the evaluator, runs apart from pair's conversation: as a
background session of Claude Code's, whose last turn's end reaches pair as a notice, so that
neither the role's end nor its waits on its own work wake the conversation, as a subagent's do."""

from __future__ import annotations

import json
import os
from typing import Any, NamedTuple

from points.store import PieceRef
from records.fault import CantRun, Refused

from sessions import background, ledger
from sessions.program import Ran, run

ROLES = ("ci-agent", "evaluator")
# Each role's record by the id of its session, which Claude Code gives each hook, so that the hook
# tells a role's turn from a piece's whatever folder the role runs in.
FOLDER = "roles"


class Start(NamedTuple):
    role: str
    folder: str
    piece: PieceRef
    """The piece that the role serves, whose session the user's answer to a point of the role's
    result goes to: the folder alone can't tell it, as a CI agent works in the user's checkout."""


def start(data: str, what: Start, word: str, claude: tuple[str, ...]) -> str:
    role, folder, piece = what
    if role not in ROLES:
        raise Refused(f"{role!r} isn't a role of pair's: give one of {', '.join(ROLES)}.")
    agent = ("--agent", f"pair:{role}", "--name", f"pair {role}")
    begun = background.begin(folder, (*agent, *claude), word, f"the {role}")
    short, session = begun.short, begun.session
    os.makedirs(os.path.join(data, FOLDER), exist_ok=True)
    with open(_path(data, session), "w", encoding="utf-8") as f:
        f.write(json.dumps({"role": role, "id": short, "folder": folder, **piece}, indent=2) + "\n")
    return session


def ended(data: str, hook: dict[str, Any], now_ns: int) -> None:
    """A turn that ends with work of the role's own in flight, such as a check it runs in the
    background, ends to be woken by that work, so only a turn that ends with none tells pair."""
    held = _read(data, hook["session_id"])
    if held is None or hook.get("background_tasks") or hook.get("session_crons"):
        return
    message = hook.get("last_assistant_message")
    told = {
        "role": held["role"],
        "repository": held["repository"],
        "branch": held["branch"],
        "session": hook["session_id"],
        "message": message,
    }
    ledger.keep(data, told, now_ns)


def is_role(data: str, hook: dict[str, Any]) -> bool:
    return _read(data, hook.get("session_id", "")) is not None


def stop(data: str, session: str) -> None:
    """The role's session stopped and taken off Claude Code's list once pair has its result, as
    a role ends with its result."""
    held = _read(data, session)
    if held is None:
        raise Refused(f"no role of pair's runs as {session} on this computer.")
    short = held["id"]
    # The user may have removed the session in agent view.
    if background.entry(held["folder"], short):
        _must(held["folder"], "stop", short)
        _must(held["folder"], "rm", short)
    os.remove(_path(data, session))


def _read(data: str, session: str) -> dict[str, Any] | None:
    path = _path(data, session)
    if not (session and os.path.isfile(path)):
        return None
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _path(data: str, session: str) -> str:
    return os.path.join(data, FOLDER, f"{session}.json")


def _must(folder: str, *args: str) -> Ran:
    ran = _claude(folder, *args)
    if ran.code:
        raise CantRun(f"claude {args[0]} failed for the role's session {args[-1]}: {ran.said}")
    return ran


def _claude(folder: str, *args: str) -> Ran:
    return run(["claude", *args], cwd=folder)
