"""Which of what a look finds is news to dog: a failure on a commit that the watch hasn't met
failing, and a pass of a mend on a commit that it hasn't met passing, so that a failure wakes the
CI agent once and fails anew only after a push. What it met lies in the watch alone, so that the
first look of each conversation of dog meets each failure that stands."""

from __future__ import annotations

from typing import Any

from watch.github import Pull


class Met:
    def __init__(self) -> None:
        self._failing: set[tuple[str, int, str]] = set()
        self._passing: set[tuple[str, int, str]] = set()

    def news(self, repository: str, pulls: list[Pull]) -> list[dict[str, Any]]:
        branches = {pull.branch for pull in pulls}
        news = []
        for pull in pulls:
            met = (repository, pull.number, pull.commit)
            if pull.failed_checks and met not in self._failing:
                self._failing.add(met)
                news.append({**_told(repository, pull, "failed"), "checks": pull.failed_checks})
            is_a_mend = pull.into in branches
            if is_a_mend and pull.passed and met not in self._passing:
                self._passing.add(met)
                news.append(_told(repository, pull, "passed"))
        return news


def _told(repository: str, pull: Pull, ci: str) -> dict[str, Any]:
    return {
        "repository": repository,
        "branch": pull.branch,
        "pull": pull.number,
        "into": pull.into,
        "commit": pull.commit,
        "ci": ci,
    }
