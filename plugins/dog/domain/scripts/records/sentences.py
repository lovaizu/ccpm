from __future__ import annotations

from collections.abc import Sequence

SETTLED = ("evaluations", "arrangements")


def is_sentence(held: object) -> bool:
    return isinstance(held, str) and held.strip() != ""


def are_sentences(held: object) -> bool:
    return isinstance(held, list) and all(map(is_sentence, held))


def section(heading: str, sentences: Sequence[str]) -> str:
    if not sentences:
        return ""
    return f"{heading}\n" + "".join(f"- {sentence}\n" for sentence in sentences)
