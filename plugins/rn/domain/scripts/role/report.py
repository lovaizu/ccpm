"""What rn's orchestrator is shown beside a background agent's report."""

from __future__ import annotations

import json
import os
from typing import Any

from fault import Answer

# In this form the orchestrator went by the section, where having read it at the start didn't do.
_HOLDS = "This part of rn's orchestrator.md holds now, as at every turn:"
_SECTION = "### The tasks"


def shown(hook: dict[str, Any], plugin_root: str) -> Answer:
    prompt = str(hook.get("prompt") or "")
    # A background command's notice comes the same way, and holds no result.
    report = prompt.startswith("<task-notification>") and "<result>" in prompt
    if not report or hook.get("agent_id"):
        return 0, "", ""
    output = {
        "hookEventName": "UserPromptSubmit",
        "additionalContext": f"{_HOLDS}\n\n{_section(plugin_root)}",
    }
    return 0, json.dumps({"hookSpecificOutput": output}), ""


def _section(plugin_root: str) -> str:
    with open(os.path.join(plugin_root, "domain", "orchestrator.md"), encoding="utf-8") as f:
        lines = f.read().splitlines()
    start = lines.index(_SECTION)
    after = range(start + 1, len(lines))
    end = next((i for i in after if lines[i].startswith("#")), len(lines))
    return "\n".join(lines[start:end]).strip()
