from __future__ import annotations

import json
import os
import re
from typing import Any

from fault import Wrong

from steering.phases import Flow

Words = dict[str, Any]
with open(os.path.join(os.path.dirname(__file__), "words.json"), encoding="utf-8") as _file:
    KNOWN: dict[str, Words] = json.load(_file)
_KANA = re.compile("[\u3041-\u30ff]")


def of(flow: Flow) -> Words:
    return {**KNOWN["en"], **flow["words"]} if "words" in flow else KNOWN[flow["language"]]


def checked(told: dict[str, Any]) -> None:
    if told["language"] not in KNOWN and "words" not in told:
        raise Wrong(
            f"rn has no words for the language {told['language']!r}; give `words` beside it, those"
            f" of {os.path.join(os.path.dirname(__file__), 'words.json')} under `en` in the"
            " language of the talk"
        )


def language_of(names: dict[str, str]) -> str:
    return "ja" if any(_KANA.search(each) for each in names.values()) else "en"
