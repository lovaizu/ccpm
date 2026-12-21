"""Which of what a look finds is news to dog: a failure on a commit that the watch hasn't met
failing, a pass of a mend on a commit that it hasn't met passing, a piece's pull request merged or
closed, and GitHub out of reach or reached again, each told once, so that a failure wakes the CI
agent once and fails anew only after a push. What it met lies in the watch alone, so that the
first look of each conversation of dog meets each failure that stands."""

from __future__ import annotations

from typing import Any

from watch.github import Pull

_OPEN = "OPEN"


class Met:
    def __init__(self) -> None:
        self._failing: set[tuple[str, int, str]] = set()
        self._passing: set[tuple[str, int, str]] = set()
        self._ended: set[tuple[str, int]] = set()
        self._unreached = False

    def news(self, repository: str, pull: Pull | None, is_a_mend: bool) -> list[dict[str, Any]]:
        if pull is None:
            return []
        if pull.state != _OPEN:
            return [] if is_a_mend else self._ended_news(repository, pull)
        news = []
        met = (repository, pull.number, pull.commit)
        if pull.failed_checks and met not in self._failing:
            self._failing.add(met)
            news.append({**_told(repository, pull), "ci": "failed", "checks": pull.failed_checks})
        if is_a_mend and pull.passed and met not in self._passing:
            self._passing.add(met)
            news.append({**_told(repository, pull), "ci": "passed"})
        return news

    def unreached(self, said: str) -> list[dict[str, Any]]:
        if self._unreached:
            return []
        self._unreached = True
        return [{"github": "unreached", "said": said}]

    def reached(self) -> list[dict[str, Any]]:
        if not self._unreached:
            return []
        self._unreached = False
        return [{"github": "reached"}]

    def _ended_news(self, repository: str, pull: Pull) -> list[dict[str, Any]]:
        if (repository, pull.number) in self._ended:
            return []
        self._ended.add((repository, pull.number))
        told = {
            "repository": repository,
            "branch": pull.branch,
            "pull": pull.number,
            "into": pull.into,
        }
        return [{**told, "state": pull.state.lower()}]


def _told(repository: str, pull: Pull) -> dict[str, Any]:
    return {
        "repository": repository,
        "branch": pull.branch,
        "pull": pull.number,
        "into": pull.into,
        "commit": pull.commit,
    }
