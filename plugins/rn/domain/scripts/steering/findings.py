from __future__ import annotations

import copy
import os
from collections.abc import Collection, Sequence
from typing import Any

import form
from fault import Wrong
from place import WorkPlace

from steering import running
from steering.designing import Steering

SETTLES = ("mended", "left")
_READ_AT = {"inspector": "inspected", "acceptance-tester": "judged"}


def taken_in(work: WorkPlace, steering: Steering, role: str, schemas: str) -> Steering:
    started = next((each for each in steering.get("running", []) if each["part"] == role), {})
    path = work.findings(role)
    if not os.path.isfile(path):
        if "commit" in started:
            raise Wrong(f"{path} isn't there; write what you found, or that you found nothing")
        return running.done(steering, role)
    schema = os.path.join(schemas, "findings.schema.json")
    found = form.held(path, schema, "what you found")["findings"]
    marked = running.done(steering, role)
    if "commit" in started:
        marked[_READ_AT[role]] = started["commit"]
    waiting = marked.pop("findings", [])
    after = max((int(each["id"][1:]) for each in waiting), default=0)
    new = [{"id": f"f{after + at}", "by": role, **each} for at, each in enumerate(found, 1)]
    if waiting or new:
        marked["findings"] = [*waiting, *new]
    return marked


def cleared(work: WorkPlace, role: str) -> None:
    path = work.findings(role)
    if os.path.isfile(path):
        os.remove(path)


def names(steering: Steering, ids: Collection[str]) -> bool:
    return any(each in _ids(steering) for each in ids)


def settled(steering: Steering, ids: Sequence[str], says: str, words: str) -> Steering:
    unknown = [each for each in ids if each not in _ids(steering)]
    if unknown:
        waiting = ", ".join(_ids(steering))
        raise Wrong(f"no finding {', '.join(unknown)} waits; name those that do: {waiting}")
    if says not in SETTLES:
        raise Wrong(f"a finding is mended or left, not {says!r}")
    marked = copy.deepcopy(steering)
    if says == "left":
        reason = " ".join(words.split())
        if not reason:
            raise Wrong(
                "the user would see nothing of what's left; give on stdin, in the language of the"
                " talk, what stays as it is and why, as they read it beside the merge's request"
            )
        marked["left"] = [*marked.get("left", []), reason]
    waiting = [each for each in marked.pop("findings") if each["id"] not in ids]
    if waiting:
        marked["findings"] = waiting
    return marked


def lines(steering: Steering) -> list[str]:
    return [f"weigh\t{each['id']}\t{_said(each)}" for each in steering.get("findings", [])]


def _said(finding: dict[str, Any]) -> str:
    return " ".join(f"{finding['what']} ({', '.join(finding['where'])})".split())


def _ids(steering: Steering) -> list[str]:
    return [each["id"] for each in steering.get("findings", [])]
