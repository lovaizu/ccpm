"""Decides whether rn's hook turns down a prompt by which Claude Code would ask the user to approve
an act, and what it tells the agent then. dev/rn/architecture.md says why."""

from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any

from fault import Answer

USAGE = "usage: permission requested   (Claude Code's input of PermissionRequest on stdin)\n"
# Claude Code names a plugin's agent in `agent_type` as `<plugin>:<agent>`.
_RN_AGENT = "rn:"
# In any other mode the prompt is how the user decides, so the hook acts in this one alone.
_UNASKED = "bypassPermissions"
# The tools whose prompt is itself a question to the user.
_QUESTIONS = {"AskUserQuestion", "ExitPlanMode"}
_RN_SKILL = "rn:up"
# How Claude Code writes, in the text of a user entry of the record, a command that the user typed.
_RN_START = f"<command-name>/{_RN_SKILL}</command-name>"
TURNED_DOWN = (
    "permission: rn turns down this approval prompt, so that the work runs on without waiting for"
    " the user. Write the same act so that it meets what the prompt guards against, such as an rm"
    ' with each path written literally or each variable in it guarded as "${VAR:?}", which stops'
    " the shell where the variable is empty, and run it again. Never reach the act by another tool"
    " or route, which the prompt wouldn't see. Where you can't write it so, don't run it: ask for"
    " it, saying what it would do and why, and go on with the rest of the work."
)


def main(argv: Sequence[str], given: str) -> Answer:
    """`permission requested`'s answer to Claude Code's input of PermissionRequest: the decision
    that denies the prompt with TURNED_DOWN where an agent of rn or a conversation that runs rn
    meets it, else nothing, which leaves the prompt to the user."""
    if list(argv) != ["requested"]:
        return 2, "", USAGE
    hook = json.loads(given)
    left_to_user = hook.get("permission_mode") != _UNASKED or hook.get("tool_name") in _QUESTIONS
    if left_to_user or not _in_rn(hook):
        return 0, "", ""
    decision = {"behavior": "deny", "message": TURNED_DOWN}
    output = {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": decision}}
    return 0, json.dumps(output) + "\n", ""


def _in_rn(hook: dict[str, Any]) -> bool:
    agent = str(hook.get("agent_type") or "")
    return agent.startswith(_RN_AGENT) or _runs_rn(hook.get("transcript_path"))


def _runs_rn(transcript: object) -> bool:
    if not isinstance(transcript, str) or not os.path.isfile(transcript):
        return False
    with open(transcript, encoding="utf-8", errors="replace") as f:
        return any(_starts_rn(line) for line in f)


def _starts_rn(line: str) -> bool:
    # A record holds every entry of the conversation, so only a line that names the skill is read
    # as JSON.
    if _RN_SKILL not in line:
        return False
    try:
        entry = json.loads(line)
    except ValueError:
        # The last line, while Claude Code still writes it.
        return False
    said = entry.get("message", {}).get("content")
    if entry.get("type") == "user":
        return isinstance(said, str) and _RN_START in said
    return entry.get("type") == "assistant" and isinstance(said, list) and any(map(_calls_rn, said))


def _calls_rn(part: object) -> bool:
    # Claude Code writes an AI's call of a skill as a tool_use part of an assistant entry.
    if not isinstance(part, dict) or part.get("type") != "tool_use" or part.get("name") != "Skill":
        return False
    called = part.get("input")
    return isinstance(called, dict) and called.get("skill") == _RN_SKILL
