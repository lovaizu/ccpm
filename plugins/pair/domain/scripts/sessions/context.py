"""How much of its context a piece's session uses, as Claude Code's transcript of the session
records it at its last reply, and the line past which pair starts the session anew."""

from __future__ import annotations

import json

# The line at which the relay restarted sessions, well before Claude Code compacts a context of
# itself.
LARGE_TOKENS = 300_000
# What the session holds once it replied: the context that the reply's request held, in its three
# parts, and the reply itself.
_COUNTED = (
    "input_tokens",
    "cache_creation_input_tokens",
    "cache_read_input_tokens",
    "output_tokens",
)


def used_tokens(transcript: str) -> int:
    used = 0
    with open(transcript, encoding="utf-8") as f:
        for line in f:
            # Only a reply holds the use, and parsing each line of a long session's transcript
            # whole would slow each turn's end.
            entry = json.loads(line) if '"assistant"' in line else {}
            if entry.get("type") == "assistant":
                usage = entry["message"]["usage"]
                used = sum(usage[counted] for counted in _COUNTED)
    return used


def is_large(tokens: int) -> bool:
    return tokens > LARGE_TOKENS
