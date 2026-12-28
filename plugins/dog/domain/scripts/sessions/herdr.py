from __future__ import annotations

import json
from typing import Any

from clock import Clock
from fault import CantRun
from program import run

from sessions import checkout
from sessions.launch import Launch
from sessions.register import Piece, Place
from sessions.turn import Shown

WAY = "herdr"
_AGENT_STOPPED_AT_A_STARTUP_QUESTION = "agent_not_ready"
_CLAUDE_EXIT_COMMAND = "/exit"
_AT_REST = ("idle", "done")


class _Failed(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def made(piece: Piece, _: str) -> Place:
    return _place(
        piece,
        _herdr(
            "worktree", "create", "--cwd", piece.checkout, "--branch", piece.branch, "--no-focus"
        ),
    )


def opened(piece: Piece, worktree: str) -> Place:
    try:
        return _open(piece, worktree)
    except _Failed as failed:
        raise CantRun(
            f"herdr didn't open the worktree {worktree} that holds the branch of {piece.named}:"
            f" {failed}."
        ) from None


def start(launch: Launch) -> Place:
    piece = launch.place.piece
    try:
        session = _open(piece, launch.place.worktree)
        _run_agent(session.ids["pane"], launch)
    except _Failed as failed:
        said = (
            launch.advice_on_claudes_startup_question()
            if failed.code == _AGENT_STOPPED_AT_A_STARTUP_QUESTION
            else str(failed)
        )
        raise CantRun(f"herdr didn't start the session of {piece.named}: {said}") from None
    return session


def shown(session: Place) -> Shown:
    try:
        agent = _herdr("agent", "get", session.ids["pane"])["agent"]
    except _Failed as failed:
        raise CantRun(
            f"herdr didn't show the session of {session.piece.named}, in its workspace"
            f" {session.piece.branch}: {failed}"
        ) from None
    status = agent["agent_status"]
    return Shown(status == "working", status in _AT_REST, agent["state_change_seq"])


def say(session: Place, word: str, _: Clock, __: float) -> None:
    _prompt(session, word)


def end(session: Place) -> None:
    _prompt(session, _CLAUDE_EXIT_COMMAND)


def remove(place: Place, loss_confirmed: bool) -> None:
    force = ("--force",) if loss_confirmed else ()
    try:
        _herdr("worktree", "remove", "--workspace", place.ids["workspace"], *force)
    except _Failed:
        checkout.remove(place.piece.checkout, place.worktree, loss_confirmed)


def _prompt(session: Place, word: str) -> None:
    try:
        _herdr("agent", "prompt", session.ids["pane"], word)
    except _Failed as failed:
        raise CantRun(
            f"herdr didn't give the word to the session of {session.piece.named}, in its workspace"
            f" {session.piece.branch}: {failed}"
        ) from None


def _open(piece: Piece, worktree: str) -> Place:
    return _place(
        piece,
        _herdr("worktree", "open", "--cwd", piece.checkout, "--path", worktree, "--no-focus"),
    )


def _place(piece: Piece, told: dict[str, Any]) -> Place:
    ids = {"workspace": told["workspace"]["workspace_id"], "pane": told["root_pane"]["pane_id"]}
    return Place(piece, told["worktree"]["path"], WAY, ids)


def _run_agent(pane: str, launch: Launch) -> None:
    unique_lowercase_name = "dog-" + pane.replace(":", "-").lower()
    options = ("--", *launch.options) if launch.options else ()
    _herdr("agent", "start", unique_lowercase_name, "--kind", "claude", "--pane", pane, *options)
    _herdr("agent", "prompt", pane, launch.first_word)


def _herdr(*args: str) -> dict[str, Any]:
    ran = run(["herdr", *args])
    if ran.code:
        error = json.loads(ran.said)["error"]
        raise _Failed(error["code"], error["message"])
    return json.loads(ran.out)["result"]
