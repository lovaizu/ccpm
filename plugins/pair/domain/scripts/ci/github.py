"""What gh tells of the pull requests' CI and of GitHub's rate limit, read into the form that
the watch works with, so that a change of gh's output touches this module alone."""

from __future__ import annotations

import json
from typing import NamedTuple

from sessions.program import run

# More open pull requests than a repository holds at once, as gh lists 30 alone by default, and
# more cost no more of the limit in the recorded runs.
_LIMIT = "100"
_FIELDS = "number,headRefName,headRefOid,baseRefName,statusCheckRollup"
_FAILED = "FAILURE"
# What a check gives where nothing it checked failed, as GitHub gives for a job that its condition
# skipped, such as ccpm's prose, and for a check that found nothing to say, such as CodeQL's.
_PASSING = {"SUCCESS", "NEUTRAL", "SKIPPED"}
_COMPLETED = "COMPLETED"
_OPEN = "OPEN"


class Pull(NamedTuple):
    number: int
    branch: str
    into: str
    commit: str
    failed_checks: list[str]
    passed: bool
    """Every check of the commit ran, and none failed."""


class Rate(NamedTuple):
    remaining: int
    reset_epoch_seconds: float


class Unreached(Exception):
    """gh's own words, where it couldn't answer."""


def pulls(repository: str) -> list[Pull]:
    ran = run(
        ["gh", "pr", "list", "--repo", repository, "--state", "open", "--limit", _LIMIT]
        + ["--json", _FIELDS]
    )
    if ran.code:
        raise Unreached(ran.said)
    return [_pull(each) for each in json.loads(ran.out)]


def pull_ended(repository: str, branch: str) -> bool:
    """The branch has had a pull request, and none of them is open."""
    ran = run(
        ["gh", "pr", "list", "--repo", repository, "--head", branch, "--state", "all"]
        + ["--limit", _LIMIT, "--json", "state"]
    )
    if ran.code:
        raise Unreached(ran.said)
    states = [each["state"] for each in json.loads(ran.out)]
    return bool(states) and _OPEN not in states


def rate() -> Rate | None:
    """GitHub's GraphQL limit, as gh lists pull requests by GraphQL. Its read costs none of it."""
    ran = run(["gh", "api", "rate_limit"])
    if ran.code:
        return None
    graphql = json.loads(ran.out)["resources"]["graphql"]
    return Rate(graphql["remaining"], float(graphql["reset"]))


def _pull(listed: dict) -> Pull:
    # gh gives null, not an empty list, for a commit that no check ran on yet.
    checks = listed["statusCheckRollup"] or []
    return Pull(
        listed["number"],
        listed["headRefName"],
        listed["baseRefName"],
        listed["headRefOid"],
        [check["name"] for check in checks if check["conclusion"] == _FAILED],
        bool(checks)
        and all(
            check["status"] == _COMPLETED and check["conclusion"] in _PASSING for check in checks
        ),
    )
