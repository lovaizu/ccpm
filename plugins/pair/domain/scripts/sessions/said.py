"""Which texts a piece's session wrote in the turn that a notice ends, as the transcript holds
them, so that a point carries all of them and no other part reads the transcript."""

from __future__ import annotations

import json
from typing import Any


def turn_texts(transcript_path: str, last_message: str | None) -> list[str]:
    try:
        with open(transcript_path, encoding="utf-8") as f:
            entries = [json.loads(line) for line in f if line.strip()]
    except OSError:
        return [last_message] if last_message else []
    texts = _last_turn(entries)
    if last_message and texts[-1:] != [last_message]:
        texts.append(last_message)
    return texts


def _last_turn(entries: list[dict[str, Any]]) -> list[str]:
    texts: list[str] = []
    for entry in entries:
        if _is_prompt(entry):
            texts = []
        elif entry.get("type") == "assistant":
            texts += [
                block["text"]
                for block in _blocks(entry["message"])
                if block.get("type") == "text" and block["text"].strip()
            ]
    return texts


def _is_prompt(entry: dict[str, Any]) -> bool:
    """A user row that holds a person's words, not a tool's result, which the turn goes on past."""
    if entry.get("type") != "user" or entry.get("isMeta"):
        return False
    return any(block.get("type") != "tool_result" for block in _blocks(entry["message"]))


def _blocks(message: dict[str, Any]) -> list[dict[str, Any]]:
    content = message["content"]
    return [{"type": "text", "text": content}] if isinstance(content, str) else content
