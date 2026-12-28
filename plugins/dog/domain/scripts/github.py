from __future__ import annotations

import json
from typing import Literal, NamedTuple

from program import run

_FIELDS = "number,headRefName,headRefOid,baseRefName,state,statusCheckRollup"
_FAILED = {"FAILURE", "ERROR"}
_CONCLUSIONS_WHERE_NOTHING_FAILED = {"SUCCESS", "NEUTRAL", "SKIPPED"}
_COMPLETED = "COMPLETED"
_COMMIT_STATUS = "StatusContext"


class Pull(NamedTuple):
    number: int
    branch: str
    into: str
    commit: str
    state: Literal["OPEN", "MERGED", "CLOSED"]
    failed_checks: list[str]
    every_check_passed: bool


class _Check(NamedTuple):
    name: str
    result: str


class Rate(NamedTuple):
    remaining: int
    reset_epoch_seconds: float


class Unreached(Exception):
    pass


def newest_pull_of(repository: str, branch: str) -> Pull | None:
    ran = run(
        ["gh", "pr", "list", "--repo", repository, "--head", branch, "--state", "all"]
        + ["--limit", "1", "--json", _FIELDS]
    )
    if ran.code:
        raise Unreached(ran.said)
    listed = json.loads(ran.out)
    return _pull(listed[0]) if listed else None


def graphql_rate() -> Rate | None:
    ran = run(["gh", "api", "rate_limit"])
    if ran.code:
        return None
    graphql = json.loads(ran.out)["resources"]["graphql"]
    return Rate(graphql["remaining"], float(graphql["reset"]))


def _pull(listed: dict) -> Pull:
    checks = [_check(each) for each in listed["statusCheckRollup"] or []]
    return Pull(
        listed["number"],
        listed["headRefName"],
        listed["baseRefName"],
        listed["headRefOid"],
        listed["state"],
        [check.name for check in checks if check.result in _FAILED],
        bool(checks) and all(check.result in _CONCLUSIONS_WHERE_NOTHING_FAILED for check in checks),
    )


def _check(listed: dict) -> _Check:
    if listed["__typename"] == _COMMIT_STATUS:
        return _Check(listed["context"], listed["state"])
    ended = listed["status"] == _COMPLETED
    return _Check(listed["name"], listed["conclusion"] if ended else listed["status"])
