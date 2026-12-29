from __future__ import annotations

from typing import Any

from github import Pull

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
        told = {**_told(repository, pull), "commit": pull.commit}
        if pull.failed_checks and met not in self._failing:
            self._failing.add(met)
            news.append({**told, "ci": "failed", "checks": pull.failed_checks})
        if is_a_mend and pull.every_check_passed and met not in self._passing:
            self._passing.add(met)
            news.append({**told, "ci": "passed"})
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
        return [{**_told(repository, pull), "state": pull.state.lower()}]


def _told(repository: str, pull: Pull) -> dict[str, Any]:
    return {
        "repository": repository,
        "branch": pull.branch,
        "pull": pull.number,
        "into": pull.into,
    }
