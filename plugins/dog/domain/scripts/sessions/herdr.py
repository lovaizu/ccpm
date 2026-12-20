"""How a piece's session runs where the user has herdr: as herdr's agent in the workspace of
herdr's own worktree of the piece's branch, so that the user sees and opens it where they run the
rest of their work."""

from __future__ import annotations

import json
from typing import Any

from records.fault import CantRun, Refused

from sessions import checkout
from sessions.program import run
from sessions.register import Launch, Piece, Session

WAY = "herdr"
# herdr's code for an agent that stopped at a question of its interface as it started, such as
# Claude Code's question whether to trust the folder.
_NOT_READY = "agent_not_ready"


class _Failed(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code


def start(launch: Launch) -> Session:
    session = worktree(launch.piece)
    ids = session.ids
    # herdr names an agent by a name unique among its live agents, as each pane's ID is. A name
    # takes lowercase letters alone, while a pane's ID such as wB:p1 holds capitals.
    name = "dog-" + ids["pane"].replace(":", "-").lower()
    try:
        loads = ("--", *launch.claude) if launch.claude else ()
        _herdr("agent", "start", name, "--kind", "claude", "--pane", ids["pane"], *loads)
        _herdr("agent", "prompt", ids["pane"], launch.word)
    except _Failed as failed:
        _herdr("worktree", "remove", "--workspace", ids["workspace"])
        said = launch.at_a_question() if failed.code == _NOT_READY else str(failed)
        raise CantRun(f"herdr didn't start the session of {session.piece.named}: {said}") from None
    return session


def worktree(piece: Piece) -> Session:
    """herdr's worktree of the piece's branch, in a workspace of its own, which herdr shows the
    user as it shows only the worktrees that it made."""
    made = _herdr(
        "worktree", "create", "--cwd", piece.checkout, "--branch", piece.branch, "--no-focus"
    )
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
    raise Refused(
        f"herdr ends the session of {session.piece.named} only with its workspace, which holds its"
        " worktree: remove the worktree with it, or have the user close the session's pane in"
        " herdr."
    )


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
