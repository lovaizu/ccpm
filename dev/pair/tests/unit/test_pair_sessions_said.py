"""The cases of sessions/said.py, each with its Given, When, and Then.
Each body is a skip marked TODO(rn@ccpm): until the first task of development fills it."""

from __future__ import annotations

import pytest


def test_turntexts_runs_a_transcript_whose_last_turn_holds_a() -> None:
    r"""Given a transcript whose last turn holds a text, a tool use, and a second text.
    When turn_texts runs.
    Then it gives both texts in order.
    """
    pytest.skip("TODO(rn@ccpm): fill turntexts_runs_a_transcript_whose_last_turn_holds_a")


def test_turntexts_runs_a_transcript_of_two_turns_the_last() -> None:
    r"""Given a transcript of two turns, the last of which holds a tool result between two texts.
    When turn_texts runs.
    Then it gives the last turn's texts alone, as a tool result is no prompt and the turn goes on.
    """
    pytest.skip("TODO(rn@ccpm): fill turntexts_runs_a_transcript_of_two_turns_the_last")


def test_turntexts_runs_a_last_turn_with_a_thinking_block() -> None:
    r"""Given a last turn with a thinking block, a tool block, and one row of two text blocks.
    When turn_texts runs.
    Then it gives the two text blocks in order and nothing of the others.
    """
    pytest.skip("TODO(rn@ccpm): fill turntexts_runs_a_last_turn_with_a_thinking_block")


def test_turntexts_runs_a_transcript_that_lacks_the_hooks_last() -> None:
    r"""Given a transcript that lacks the hook's last message, and one that holds it as its last
        text.
    When turn_texts runs for each.
    Then the first gives the texts and the message once at the end, and the second gives the texts
        without the message twice.
    """
    pytest.skip("TODO(rn@ccpm): fill turntexts_runs_a_transcript_that_lacks_the_hooks_last")


def test_turntexts_runs_a_transcript_path_that_cant_be_read() -> None:
    r"""Given a transcript path that can't be read, with a last message, and with none.
    When turn_texts runs for each.
    Then the first gives the message alone and the second gives none.
    """
    pytest.skip("TODO(rn@ccpm): fill turntexts_runs_a_transcript_path_that_cant_be_read")
