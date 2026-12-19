"""The cases of sessions/said.py, each with its Given, When, and Then."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from sessions import said


def _prompt(text: str) -> dict[str, Any]:
    return {"type": "user", "message": {"role": "user", "content": text}}


def _result() -> dict[str, Any]:
    block = {"type": "tool_result", "tool_use_id": "t1", "content": "done"}
    return {"type": "user", "message": {"role": "user", "content": [block]}}


def _reply(*blocks: dict[str, str]) -> dict[str, Any]:
    return {"type": "assistant", "message": {"role": "assistant", "content": list(blocks)}}


def _text(text: str) -> dict[str, str]:
    return {"type": "text", "text": text}


def _transcript(tmp_path: Path, *entries: dict[str, Any]) -> str:
    path = tmp_path / "transcript.jsonl"
    path.write_text("".join(json.dumps(each) + "\n" for each in entries))
    return str(path)


def test_turntexts_runs_a_transcript_whose_last_turn_holds_a(tmp_path: Path) -> None:
    r"""Given a transcript whose last turn holds a text, a tool use, and a second text.
    When turn_texts runs.
    Then it gives both texts in order.
    """
    path = _transcript(
        tmp_path,
        _prompt("go"),
        _reply(_text("first")),
        _reply({"type": "tool_use", "text": "ls"}),
        _reply(_text("second")),
    )
    assert said.turn_texts(path, "second") == ["first", "second"]


def test_turntexts_runs_a_transcript_of_two_turns_the_last(tmp_path: Path) -> None:
    r"""Given a transcript of two turns, the last of which holds a tool result between two texts.
    When turn_texts runs.
    Then it gives the last turn's texts alone, as a tool result is no prompt and the turn goes on.
    """
    path = _transcript(
        tmp_path,
        _prompt("one"),
        _reply(_text("old")),
        _prompt("two"),
        _reply(_text("before the tool")),
        _result(),
        _reply(_text("after the tool")),
    )
    assert said.turn_texts(path, "after the tool") == ["before the tool", "after the tool"]


def test_turntexts_runs_a_last_turn_with_a_thinking_block(tmp_path: Path) -> None:
    r"""Given a last turn with a thinking block, a tool block, and one row of two text blocks.
    When turn_texts runs.
    Then it gives the two text blocks in order and nothing of the others.
    """
    path = _transcript(
        tmp_path,
        _prompt("go"),
        _reply({"type": "thinking", "thinking": "hmm"}),
        _reply({"type": "tool_use", "text": "ls"}),
        _reply(_text("one"), _text("two")),
    )
    assert said.turn_texts(path, "two") == ["one", "two"]


def test_turntexts_runs_a_transcript_that_lacks_the_hooks_last(tmp_path: Path) -> None:
    r"""Given a transcript that lacks the hook's last message, and one that holds it as its last
        text.
    When turn_texts runs for each.
    Then the first gives the texts and the message once at the end, and the second gives the texts
        without the message twice.
    """
    lacking = _transcript(tmp_path, _prompt("go"), _reply(_text("work")))
    assert said.turn_texts(lacking, "the end") == ["work", "the end"]
    holding = _transcript(tmp_path, _prompt("go"), _reply(_text("work"), _text("the end")))
    assert said.turn_texts(holding, "the end") == ["work", "the end"]


def test_turntexts_runs_a_transcript_path_that_cant_be_read(tmp_path: Path) -> None:
    r"""Given a transcript path that can't be read, with a last message, and with none.
    When turn_texts runs for each.
    Then the first gives the message alone and the second gives none.
    """
    missing = str(tmp_path / "none.jsonl")
    assert said.turn_texts(missing, "the end") == ["the end"]
    assert said.turn_texts(missing, None) == []
