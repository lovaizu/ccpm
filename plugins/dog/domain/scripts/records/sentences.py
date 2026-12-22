"""The form of the sentences that dog keeps in the user's name, the same for every piece's in the
knowledge and for one piece's in its record."""

from __future__ import annotations

from collections.abc import Sequence

# The lists that the user settles both for every piece and for one piece.
SETTLED = ("evaluations", "arrangements")


def is_sentence(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def are_sentences(held: object) -> bool:
    return isinstance(held, list) and all(map(is_sentence, held))


def section(heading: str, sentences: Sequence[str]) -> str:
    if not sentences:
        return ""
    return f"{heading}\n" + "".join(f"- {sentence}\n" for sentence in sentences)
