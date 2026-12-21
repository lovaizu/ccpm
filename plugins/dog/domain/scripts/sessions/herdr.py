"""How a piece's session runs where the user has herdr: as herdr's agent in the workspace of
herdr's own worktree of the piece's branch, which stays once the session ends, so that the user
sees and opens it where they run the rest of their work."""

from __future__ import annotations

import json
from typing import Any

from records.fault import CantRun

from sessions import checkout
from sessions.program import run
from sessions.register import Launch, Piece, Session

WAY = "herdr"
# herdr's code for an agent that stopped at a question of its interface as it started, such as
# Claude Code's question whether to trust the folder.
_NOT_READY = "agent_not_ready"
# Claude Code's own command that ends it, which leaves the pane at its shell, so that the
# workspace and its worktree stay where the user works, as herdr ends an agent only with its pane.
_EXIT = "/exit"


class _Failed(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def start(launch: Launch) -> Session:
    session = worktree(launch.piece)
    try:
        _run_agent(session, launch)
    except _Failed as failed:
        _herdr("worktree", "remove", "--workspace", session.ids["workspace"])
        raise _not_started(launch, failed) from None
    return session


def resume(launch: Launch) -> Session:
    """The session started again in the worktree that a stop kept, in its workspace where it stays
    open, or in one that herdr opens anew where the user closed it, which left the worktree."""
    try:
        session = _session(launch.piece, _open(launch.piece, launch.worktree))
        _run_agent(session, launch)
    except _Failed as failed:
        raise _not_started(launch, failed) from None
    return session


def opened(piece: Piece, worktree: str) -> Session:
    """herdr's workspace of a worktree that held the piece's branch before dog, so that the user
    sees it in herdr as they see the worktrees that herdr made."""
    try:
        return _session(piece, _open(piece, worktree))
    except _Failed as failed:
        raise CantRun(
            f"herdr didn't open the worktree {worktree} that holds the branch of {piece.named}:"
            f" {failed}."
        ) from None


def _open(piece: Piece, worktree: str) -> dict[str, Any]:
    return _herdr("worktree", "open", "--cwd", piece.checkout, "--path", worktree, "--no-focus")


def _run_agent(session: Session, launch: Launch) -> None:
    ids = session.ids
    # herdr names an agent by a name unique among its live agents, as each pane's ID is. A name
    # takes lowercase letters alone, while a pane's ID such as wB:p1 holds capitals.
    name = "dog-" + ids["pane"].replace(":", "-").lower()
    loads = ("--", *launch.claude) if launch.claude else ()
    _herdr("agent", "start", name, "--kind", "claude", "--pane", ids["pane"], *loads)
    _herdr("agent", "prompt", ids["pane"], launch.word)


def _not_started(launch: Launch, failed: _Failed) -> CantRun:
    said = launch.at_a_question() if failed.code == _NOT_READY else str(failed)
    return CantRun(f"herdr didn't start the session of {launch.piece.named}: {said}")


def worktree(piece: Piece) -> Session:
    """herdr's worktree of the piece's branch, in a workspace of its own, which herdr shows the
    user as it shows only the worktrees that it made."""
    made = _herdr(
        "worktree", "create", "--cwd", piece.checkout, "--branch", piece.branch, "--no-focus"
    )
    return _session(piece, made)


def _session(piece: Piece, made: dict[str, Any]) -> Session:
    ids = {"workspace": made["workspace"]["workspace_id"], "pane": made["root_pane"]["pane_id"]}
    return Session(piece, made["worktree"]["path"], WAY, ids)


def say(session: Session, word: str) -> bool:
    try:
        _herdr("agent", "prompt", session.ids["pane"], word)
    except _Failed as failed:
        raise CantRun(
            f"herdr didn't give the word to the session of {session.piece.named}, in its workspace"
            f" {session.piece.branch}: {failed}"
        ) from None
    return True


def end(session: Session) -> None:
    say(session, _EXIT)


def stop(session: Session) -> None:
    try:
        _herdr("worktree", "remove", "--workspace", session.ids["workspace"])
    except _Failed:
        # The user may have closed the workspace in herdr, which ends the session and leaves the
        # worktree behind.
        checkout.remove(session.piece.checkout, session.worktree)


def _herdr(*args: str) -> dict[str, Any]:
    ran = run(["herdr", *args])
    if ran.code:
        error = json.loads(ran.said)["error"]
        raise _Failed(error["code"], error["message"])
    return json.loads(ran.out)["result"]
