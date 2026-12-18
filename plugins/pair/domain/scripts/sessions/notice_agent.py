"""How the notice agent's session runs: started as a background session of Claude Code's, woken
with each later word once its turn has ended, and stopped with the conversation, its turn's end
known by pair's Stop hook as a role's is, so that the end comes back to no one as a notice."""

from __future__ import annotations

import json
import os
from typing import Any, Literal, TypedDict

from records.fault import Refused

from sessions import background

_RECORD = "notice-agent.json"
_AGENT = (
    "--agent",
    "pair:notice-agent",
    "--name",
    "pair notice-agent",
    # The agent's file carries no permission mode, and no one is there to answer a question.
    "--permission-mode",
    "bypassPermissions",
)
_WHOSE = "the notice agent"


class AgentTurn(TypedDict):
    """What `notice-agent turn` prints, in the form of `agent-turn.schema.json`."""

    state: Literal["none", "running", "ended", "gone"]
    ends: int
    """The turns that ended, from 0."""
    said: str


def give(data: str, folder: str, word: str, claude: tuple[str, ...]) -> Literal["started", "woken"]:
    held = _read(data)
    if held is not None and background.entry(held["folder"], held["id"]):
        if held["isRunning"]:
            raise Refused(
                "the notice agent's turn runs: give again once `notice-agent turn` says ended."
            )
        background.wake(held["folder"], held["id"], held["session"], word, f"{_WHOSE}'s session")
        _write(data, {**held, "isRunning": True})
        return "woken"
    begun = background.begin(folder, (*_AGENT, *claude), word, _WHOSE)
    # A new session goes on counting the ends, so that bell meets each end once.
    ends = held["ends"] if held is not None else 0
    said = held["said"] if held is not None else ""
    _write(
        data,
        {
            "id": begun.short,
            "session": begun.session,
            "folder": folder,
            "isRunning": True,
            "ends": ends,
            "said": said,
        },
    )
    return "started"


def turn(data: str) -> AgentTurn:
    held = _read(data)
    if held is None:
        return {"state": "none", "ends": 0, "said": ""}
    if not background.entry(held["folder"], held["id"]):
        state: Literal["running", "ended", "gone"] = "gone"
    else:
        state = "running" if held["isRunning"] else "ended"
    return {"state": state, "ends": held["ends"], "said": held["said"]}


def is_agent(data: str, hook: dict[str, Any]) -> bool:
    held = _read(data)
    return held is not None and held["session"] == hook.get("session_id")


def ended(data: str, hook: dict[str, Any]) -> None:
    """A turn that ends with work of its own in flight ends to be woken by that work, as a role's
    does, so only a turn that ends with none is an end."""
    held = _read(data)
    if held is None or hook.get("background_tasks") or hook.get("session_crons"):
        return
    said = hook.get("last_assistant_message") or ""
    _write(data, {**held, "isRunning": False, "ends": held["ends"] + 1, "said": said})


def stop(data: str) -> None:
    held = _read(data)
    if held is None:
        return
    background.remove(held["folder"], held["id"], f"{_WHOSE}'s session")
    os.remove(_path(data))


def _read(data: str) -> dict[str, Any] | None:
    if not os.path.isfile(_path(data)):
        return None
    with open(_path(data), encoding="utf-8") as f:
        return json.load(f)


def _write(data: str, held: dict[str, Any]) -> None:
    os.makedirs(data, exist_ok=True)
    with open(_path(data), "w", encoding="utf-8") as f:
        f.write(json.dumps(held, indent=2) + "\n")


def _path(data: str) -> str:
    return os.path.join(data, _RECORD)
