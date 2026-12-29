from __future__ import annotations

import copy
from collections.abc import Collection, Sequence
from typing import Any

from fault import Wrong

from steering import running
from steering.running import Steering

DESIGNED = "the architect settled the design, in the steering's `design`"
NONE_YET = "the work has no design yet"
_OUT = "the architect designs the whole again, so what stands on this waits for the design: "


def with_fact(steering: Steering, fact: str, broken: Sequence[str] = ()) -> Steering:
    marked = copy.deepcopy(steering)
    left = [each["id"] for each in marked["tasks"]]
    unknown = [each for each in broken if each not in left]
    if unknown:
        raise Wrong(
            f"no task left has the id {', '.join(unknown)}; name only tasks that `steering due`"
            " names"
        )
    redesign = marked.setdefault("redesign", {})
    if fact and fact not in redesign.get("facts", []):
        redesign["facts"] = [*redesign.get("facts", []), fact]
    held = {*redesign.get("broken", []), *broken}
    if held:
        redesign["broken"] = [each for each in left if each in held]
    if fact and "asked" in marked:
        redesign["unaware"] = True
    return marked


def asked(steering: Steering) -> Steering:
    marked = copy.deepcopy(steering)
    redesign = marked.setdefault("redesign", {})
    facts = [*redesign.get("asked", []), *redesign.pop("facts", [])]
    if not facts and "design" in marked:
        raise Wrong(
            "no fact waits for a design; give the architect the new purpose, fact, or fault in"
            " words on stdin"
        )
    redesign["asked"] = facts or [NONE_YET]
    phases = marked["flow"]["phases"]
    if len(phases) > 1 and all(each["phase"] != "architecture" for each in phases):
        phases.insert(1, {"phase": "architecture"})
    if marked["flow"].get("at") not in (None, "inception"):
        marked["flow"]["at"] = "architecture"
    return marked


def designed(steering: Steering, told: dict[str, Any]) -> Steering:
    marked = copy.deepcopy(steering)
    redesign = marked.pop("redesign", {})
    given = redesign.pop("asked", [])
    marked["design"] = copy.deepcopy(told["design"])
    facts = [each for each in marked.get("facts", []) if each not in [*given, DESIGNED]]
    marked["facts"] = [*facts, *given, DESIGNED]
    if "asked" in marked:
        redesign["unaware"] = True
    return _holding(marked, redesign, {*redesign.get("broken", []), *told["broken"]})


def told(steering: Steering, facts: list[str]) -> Steering:
    marked = copy.deepcopy(steering)
    redesign = marked.pop("redesign", {})
    redesign.pop("unaware", None)
    if redesign:
        marked["redesign"] = redesign
    waits = _waits(steering)
    out = [f"{_OUT}{'; '.join(waits)}"] if waits else []
    marked["asked"] = [*(each for each in facts if not each.startswith(_OUT)), *out]
    return marked


def planned(steering: Steering, marked: Steering) -> Steering:
    marked = copy.deepcopy(marked)
    redesign = marked.pop("redesign", {})
    broken = set(redesign.get("broken", []))
    if redesign.pop("unaware", False):
        broken |= {each["id"] for each in marked["tasks"]} - {
            each["id"] for each in steering["tasks"]
        }
    elif DESIGNED in steering.get("asked", []) and not is_open(steering):
        broken = set()
    return _holding(marked, redesign, broken)


def _holding(steering: Steering, redesign: dict[str, Any], broken: set[str]) -> Steering:
    left = [each["id"] for each in steering["tasks"] if each["id"] in broken]
    held = {key: each for key, each in redesign.items() if key != "broken"}
    if left:
        held["broken"] = left
    return {**steering, "redesign": held} if held else steering


def _waits(steering: Steering) -> list[str]:
    redesign = steering.get("redesign", {})
    return [*redesign.get("asked", []), *redesign.get("facts", [])]


def is_open(steering: Steering) -> bool:
    return bool(_waits(steering))


def undecided(steering: Steering) -> list[dict[str, str]]:
    awaited = [{"question": each} for each in steering.get("awaited", [])]
    return [*awaited, *steering.get("design", {}).get("open", [])]


def settled(steering: Steering, number: str, answer: str) -> Steering:
    left = undecided(steering)
    if not number.isdigit() or not 1 <= int(number) <= len(left):
        raise Wrong(f"no question {number!r} is open; name one as `steering due` numbers it")
    if not answer:
        raise Wrong("the answer is empty; give what the user decided in words on stdin")
    marked = copy.deepcopy(steering)
    question = " ".join(left[int(number) - 1]["question"].split())
    awaited = marked.pop("awaited", [])
    if int(number) <= len(awaited):
        awaited.pop(int(number) - 1)
    else:
        marked["design"]["open"].pop(int(number) - 1 - len(awaited))
    if awaited:
        marked["awaited"] = awaited
    marked.pop("asks", None)
    decided = f"The user's, asked {question!r}: {answer}"
    marked["decisions"] = [*marked["decisions"], decided]
    if any("task" not in need for each in marked["tasks"] for need in each.get("needs", [])):
        marked["facts"] = [*marked.get("facts", []), decided]
    return marked


def stands(steering: Steering) -> bool:
    return "design" in steering or steering["flow"].get("at") == "inspection"


def is_due(steering: Steering) -> bool:
    if "purpose" not in steering or "architect" in running.ids(steering):
        return False
    return is_open(steering) or ("facts" in steering and not stands(steering))


def broken(steering: Steering) -> Collection[str]:
    return set(steering.get("redesign", {}).get("broken", []))
