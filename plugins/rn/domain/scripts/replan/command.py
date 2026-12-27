"""What a turn that the end of one of rn's roles wakes is handed beside its prompt."""

from __future__ import annotations

import glob
import json
import os
import re
from typing import Any

from agent import RN_AGENT

# The one place of the words is the orchestrator's part, under this heading.
_HEADING = "### The plan changes at every turn"
_SECTION = re.compile(rf"^{re.escape(_HEADING)}$.*?(?=^#{{1,3}} |\Z)", re.MULTILINE | re.DOTALL)
# Claude Code's notice that wakes a turn at a background end, whose id names the record of the
# subagent that ended, and no record where a command ended.
_NOTICE = re.compile(r"<task-notification>\s*<task-id>([A-Za-z0-9_-]+)</task-id>")


def main(given: str, plugin_root: str) -> str:
    """`given` is Claude Code's input of UserPromptSubmit."""
    try:
        hook = json.loads(given)
        notice = _NOTICE.match(hook["prompt"])
        if not notice or not _of_a_role(hook["transcript_path"], notice[1]):
            return ""
        return _handed(plugin_root) if _in_a_work(hook["cwd"]) else ""
    except Exception:  # noqa: BLE001 - the hook runs at every prompt, and no fault of it may stop one.
        return ""


def _of_a_role(transcript: str, agent: str) -> bool:
    session = os.path.splitext(transcript)[0]
    record = os.path.join(session, "subagents", f"agent-{agent}.meta.json")
    if not os.path.isfile(record):
        return False
    return str(_read(record)["agentType"]).startswith(RN_AGENT)


def _in_a_work(cwd: str) -> bool:
    """Only the orchestrator starts rn's roles, so a role's end tells that the conversation leads a
    work, and the steering tells that one there hasn't ended."""
    folder = cwd
    while not os.path.isdir(os.path.join(folder, ".rn")):
        if folder == os.path.dirname(folder):
            return False
        folder = os.path.dirname(folder)
    pattern = os.path.join(glob.escape(folder), ".rn", "*", "steering.json")
    return any(_unended(path) for path in sorted(glob.glob(pattern)))


def _unended(steering: str) -> bool:
    # One work's broken steering leaves the others to tell.
    try:
        return "at" in _read(steering)["flow"]
    except (OSError, ValueError, KeyError, TypeError):
        return False


def _read(path: str) -> Any:
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _handed(plugin_root: str) -> str:
    with open(os.path.join(plugin_root, "domain", "orchestrator.md"), encoding="utf-8") as f:
        section = _SECTION.search(f.read())
    if not section:
        return ""
    output = {"hookEventName": "UserPromptSubmit", "additionalContext": section[0].rstrip()}
    return json.dumps({"hookSpecificOutput": output})
