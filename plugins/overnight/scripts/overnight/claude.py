"""How a run is asked of Claude Code, and how its reply is read: done, or stopped and why."""

from __future__ import annotations

import json
import subprocess
from dataclasses import dataclass
from typing import Any

# How claude's reply begins where `--resume` names a conversation that Claude Code never kept, as
# Claude Code 2.1.332 says it.
_NO_CONVERSATION = "No conversation found with session ID"


@dataclass(frozen=True)
class Reply:
    """What a run of Claude Code gave: `done`, and, where it isn't done, the `reason` it stopped, on
    one line, else ""."""

    done: bool
    reason: str


def ask(work_dir: str, allowed_tools: str, prompt: str, session_id: str, *, new: bool) -> Reply:
    """Runs `claude -p` in `work_dir` with `prompt` on stdin and the tools that `allowed_tools`
    names, as `claude --allowed-tools` takes them; in the conversation `session_id`, a UUID, by
    `--resume`, or, where `new`, in a new conversation that takes it as its ID, by `--session-id`;
    and waits until it ends. The run is done only where claude exits 0 and its result says no
    error. Where claude can't start, such as when `work_dir` is gone or no `claude` is on the PATH,
    the run isn't done, and its reason names what's missing."""
    args = ["claude", "-p", "--output-format", "json", "--allowed-tools", allowed_tools]
    args += ["--session-id" if new else "--resume", session_id]
    try:
        ran = subprocess.run(
            args, input=prompt, capture_output=True, text=True, cwd=work_dir, check=False
        )
    except OSError as error:
        reason = f"claude couldn't start: {error.strerror}: {error.filename}"
        return Reply(done=False, reason=reason)
    result = _result(ran.stdout)
    if ran.returncode == 0 and result.get("is_error") is False:
        return Reply(done=True, reason="")
    message = result.get("result") or ran.stderr.strip()
    if not message:
        message = f"claude ended with code {ran.returncode} and no message"
    return Reply(done=False, reason=" ".join(message.split()))


def go_on(
    work_dir: str, allowed_tools: str, prompt: str, go_on_prompt: str, session_id: str
) -> Reply:
    """Runs a run that goes on in the conversation `session_id`, as ask does: by `--resume` with
    `go_on_prompt` on stdin where Claude Code kept the conversation, or, where Claude Code never
    kept it, as when the run before ended before it could, by `--session-id` under the same
    `session_id` with `prompt`, the work's own, as its first run would have. Gives the reply of the
    last of them."""
    reply = ask(work_dir, allowed_tools, go_on_prompt, session_id, new=False)
    if not reply.reason.startswith(_NO_CONVERSATION):
        return reply
    return ask(work_dir, allowed_tools, prompt, session_id, new=True)


def _result(stdout: str) -> dict[str, Any]:
    """The result object that claude printed in JSON, or {} where it printed none."""
    try:
        return json.loads(stdout)
    except json.JSONDecodeError:
        return {}
