"""How a piece's session runs where dog's own conversation runs in herdr: as herdr's agent in the
workspace of the piece's worktree, which stays once the session ends, so that the user sees and
opens it where they run the rest of their work."""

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
# herdr's code for an agent that stopped at a question of its interface as it started, such as
# Claude Code's question whether to trust the folder.
_NOT_READY = "agent_not_ready"
# Claude Code's own command that ends it, which leaves the pane at its shell, so that the
# workspace and its worktree stay where the user works, as herdr ends an agent only with its pane.
_EXIT = "/exit"
# herdr's word for an agent at rest is done until the user has seen it there, and idle after.
_AT_REST = ("idle", "done")


class _Failed(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def made(piece: Piece, _: str) -> Place:
    """By herdr, where herdr puts it, as herdr shows the user only the worktrees that it made."""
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
        # Opened again, as the user may have closed its workspace, which leaves the worktree.
        session = _open(piece, launch.place.worktree)
        _run_agent(session.ids["pane"], launch)
    except _Failed as failed:
        said = launch.at_a_question() if failed.code == _NOT_READY else str(failed)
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
    _prompt(session, _EXIT)


def remove(place: Place, loss_confirmed: bool) -> None:
    force = ("--force",) if loss_confirmed else ()
    try:
        _herdr("worktree", "remove", "--workspace", place.ids["workspace"], *force)
    except _Failed:
        # The user may have closed the workspace in herdr, which ends the session and leaves the
        # worktree behind.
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
    # herdr names an agent by a name unique among its live agents, as each pane's ID is. A name
    # takes lowercase letters alone, while a pane's ID such as wB:p1 holds capitals.
    name = "dog-" + pane.replace(":", "-").lower()
    options = ("--", *launch.options) if launch.options else ()
    _herdr("agent", "start", name, "--kind", "claude", "--pane", pane, *options)
    _herdr("agent", "prompt", pane, launch.word)


def _herdr(*args: str) -> dict[str, Any]:
    ran = run(["herdr", *args])
    if ran.code:
        error = json.loads(ran.said)["error"]
        raise _Failed(error["code"], error["message"])
    return json.loads(ran.out)["result"]
