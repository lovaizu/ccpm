from __future__ import annotations

import copy
import os
from collections.abc import Collection, Sequence
from typing import Any

import form
from fault import Wrong
from place import WorkPlace

from steering import running, unseen
from steering.designing import Steering

SETTLES = ("mended", "left")
_TRIES = "acceptance-tester"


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
    of_a_mend = "commit" in started and "remedied" in marked and unseen.READ_AT[role] in marked
    if "commit" in started:
        marked[unseen.READ_AT[role]] = started["commit"]
    if role == _TRIES:
        marked = _tried(marked, started.get("tries", 0))
    waiting = marked.pop("findings", [])
    after = max((int(each["id"][1:]) for each in waiting), default=0)
    comes_of = {"of_a_mend": True} if of_a_mend else {}
    new = [
        {"id": f"f{after + at}", "by": role, **each, **({} if "tidying" in each else comes_of)}
        for at, each in enumerate(found, 1)
    ]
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
    of_them = [each for each in steering["findings"] if each["id"] in ids]
    marked = _left(steering, of_them, words) if says == "left" else _mended(steering, of_them)
    waiting = [each for each in marked.pop("findings") if each["id"] not in ids]
    if waiting:
        marked["findings"] = waiting
    return marked


def _left(steering: Steering, of_them: list[dict[str, Any]], words: str) -> Steering:
    reason = " ".join(words.split())
    if not reason:
        raise Wrong(
            "nothing would tell what's left; give on stdin, in the language of the talk, what"
            " stays as it is and why, as the user reads it beside the merge's request where it"
            " keeps the work's people from its purpose"
        )
    marked = copy.deepcopy(steering)
    to = "untidied" if all("tidying" in each for each in of_them) else "left"
    marked[to] = [*marked.get(to, []), reason]
    return marked


def _mended(steering: Steering, of_them: list[dict[str, Any]]) -> Steering:
    marked = copy.deepcopy(steering)
    tried = [_said(each) for each in of_them if each["by"] == _TRIES]
    after_a_mend = [each["id"] for each in of_them if "of_a_mend" in each]
    if after_a_mend:
        raise Wrong(
            f"{', '.join(after_a_mend)} came of a mend or outlived it, so its design missed"
            " something; give what was found by `steering design`, and say it's mended once that"
            " design has come and the mend goes by it"
        )
    marked["remedied"] = True
    if tried and "judged" in marked:
        marked["mended"] = [*marked.get("mended", []), *tried]
    return marked


def _tried(marked: Steering, tries: int) -> Steering:
    later = marked.pop("mended", [])[tries:]
    if later:
        marked["mended"] = later
    return marked


def lines(steering: Steering) -> list[str]:
    waiting = sorted(steering.get("findings", []), key=lambda each: "tidying" in each)
    return [f"{_asks(each)}\t{each['id']}\t{_said(each)}" for each in waiting]


def _asks(finding: dict[str, Any]) -> str:
    if "of_a_mend" in finding:
        return "design"
    return "tidy" if "tidying" in finding else "weigh"


def by_a_new_design(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    marked.pop("remedied", None)
    for each in marked.get("findings", []):
        each.pop("of_a_mend", None)
    return marked


def _said(finding: dict[str, Any]) -> str:
    return " ".join(f"{finding['what']} ({', '.join(finding['where'])})".split())


def _ids(steering: Steering) -> list[str]:
    return [each["id"] for each in steering.get("findings", [])]
