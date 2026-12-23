"""What gh tells of a branch's pull request, its state and its CI, and of GitHub's rate limit, read
into the form that dog's scripts work with, so that a change of gh's output touches this module
alone."""

from __future__ import annotations

import json
from typing import NamedTuple

from program import run

_FIELDS = "number,headRefName,headRefOid,baseRefName,state,statusCheckRollup"
# ERROR is a commit status's alone, and gh counts it as failed too.
_FAILED = {"FAILURE", "ERROR"}
# What a check gives where nothing it checked failed, as GitHub gives for a job that its condition
# skipped, such as ccpm's prose, and for a check that found nothing to say, such as CodeQL's.
_PASSING = {"SUCCESS", "NEUTRAL", "SKIPPED"}
_COMPLETED = "COMPLETED"
_COMMIT_STATUS = "StatusContext"


class Pull(NamedTuple):
    number: int
    branch: str
    into: str
    commit: str
    state: str
    """OPEN, MERGED, or CLOSED, as GitHub gives it."""
    failed_checks: list[str]
    passed: bool
    """Every check run and commit status of the commit ended, and none failed."""


class _Check(NamedTuple):
    name: str
    result: str


class Rate(NamedTuple):
    remaining: int
    reset_epoch_seconds: float


class Unreached(Exception):
    """gh's own words, where it couldn't answer."""


def pull_of(repository: str, branch: str) -> Pull | None:
    """The branch's newest pull request, as gh lists the newest first, so that one reopened after a
    close is the one watched."""
    ran = run(
        ["gh", "pr", "list", "--repo", repository, "--head", branch, "--state", "all"]
        + ["--limit", "1", "--json", _FIELDS]
    )
    if ran.code:
        raise Unreached(ran.said)
    listed = json.loads(ran.out)
    return _pull(listed[0]) if listed else None


def rate() -> Rate | None:
    """GitHub's GraphQL limit, as gh lists pull requests by GraphQL. Its read costs none of it."""
    ran = run(["gh", "api", "rate_limit"])
    if ran.code:
        return None
    graphql = json.loads(ran.out)["resources"]["graphql"]
    return Rate(graphql["remaining"], float(graphql["reset"]))


def _pull(listed: dict) -> Pull:
    # gh gives null, not an empty list, for a commit that no check ran on yet.
    checks = [_check(each) for each in listed["statusCheckRollup"] or []]
    return Pull(
        listed["number"],
        listed["headRefName"],
        listed["baseRefName"],
        listed["headRefOid"],
        listed["state"],
        [check.name for check in checks if check.result in _FAILED],
        bool(checks) and all(check.result in _PASSING for check in checks),
    )


def _check(listed: dict) -> _Check:
    if listed["__typename"] == _COMMIT_STATUS:
        return _Check(listed["context"], listed["state"])
    ended = listed["status"] == _COMPLETED
    return _Check(listed["name"], listed["conclusion"] if ended else listed["status"])
