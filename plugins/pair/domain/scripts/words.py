"""The words that pair's scripts say to the user themselves, in the user's language, so that no
line above the prompt is English to a user who writes Japanese. The words of one side lie here
and nowhere else; bell's own lie in `hooks/words.ts`, which reads the same setting."""

from __future__ import annotations

import json
import os
from collections.abc import Mapping
from typing import Literal

Language = Literal["ja", "en"]

_CI = {
    "en": {"failed": "failed", "passed": "passed"},
    "ja": {"failed": "失敗しました", "passed": "通りました"},
}
_PULL = {
    "en": "{repository} pull request {pull} ({branch}): CI {ci}.",
    "ja": "{repository} のプルリクエスト {pull}（{branch}）: CI が{ci}。",
}
_TURN = {
    "en": "{repository} {branch} needs you.",
    "ja": "{repository} の {branch} があなたを待っています。",
}
_ROLE = {
    "en": "The {role} ended with no word.",
    "ja": "{role} が何も言わずに終わりました。",
}


def is_japanese(value: object) -> bool:
    """Any value of the language setting that names Japanese, as it is free text."""
    text = str(value).strip().lower()
    return text == "ja" or text.startswith("ja-") or "japanese" in text or "日本語" in text


def language_of(environ: Mapping[str, str]) -> Language:
    """The language of Claude Code's `language` setting of the user: Japanese where it names
    Japanese, English where it names another or none, or where no setting can be read."""
    config = environ.get("CLAUDE_CONFIG_DIR") or os.path.join(
        environ.get("HOME") or os.path.expanduser("~"), ".claude"
    )
    try:
        with open(os.path.join(config, "settings.json"), encoding="utf-8") as f:
            held = json.load(f).get("language")
    except (OSError, ValueError, AttributeError):
        return "en"
    return "ja" if held is not None and is_japanese(held) else "en"


def pull_request(language: Language, repository: str, pull: object, branch: str, ci: str) -> str:
    return _PULL[language].format(
        repository=repository, pull=pull, branch=branch, ci=_CI[language].get(ci, ci)
    )


def needs_you(language: Language, repository: str, branch: str) -> str:
    return _TURN[language].format(repository=repository, branch=branch)


def ended_with_no_word(language: Language, role: str) -> str:
    return _ROLE[language].format(role=role)
