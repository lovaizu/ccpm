"""How the work's design is asked for and taken, and what waits while it's made. No plan is made
before the first design, and once a new one is asked for, only what stands on what broke waits, as
that would be made again, while the rest is planned and made on."""

from __future__ import annotations

import copy
from collections.abc import Collection, Sequence
from typing import Any

from fault import Wrong

from steering import running

# A steering as `json.load` gives it, in its schema's form.
Steering = dict[str, Any]
# What tells the decomposer that a plan made before no longer holds.
DESIGNED = "the architect settled the design, in the steering's `design`"
NONE_YET = "the work has no design yet"
_OUT = "the architect designs the whole again, so what stands on this waits for the design: "


def with_fact(steering: Steering, fact: str, broken: Sequence[str] = ()) -> Steering:
    """Beside the fact, the tasks that stand on what it breaks, which wait for the design, while
    each other goes on."""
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
    """An architect that stopped left no design, so the next gets the same facts, with those that
    came since. The work stands in the architecture again, as its user would else read that it's
    tried whole while it's designed and made anew."""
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
    # An older rn's work may have left it out, and the line to the user would go on saying so.
    if len(phases) > 1 and all(each["phase"] != "architecture" for each in phases):
        phases.insert(1, {"phase": "architecture"})
    if marked["flow"].get("at") not in (None, "inception"):
        marked["flow"]["at"] = "architecture"
    return marked


def designed(steering: Steering, told: dict[str, Any]) -> Steering:
    """What the architect was given goes on to the decomposer, as a design says how the parts stand,
    not what's new for the plan. The tasks that the architect found to stand on what no longer holds
    wait beside those that the orchestrator named."""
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
    """A decomposer started now knows of each design asked for or settled, so that it plans what one
    still out can't touch."""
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
    """Which tasks wait for the design once a plan is taken: none after the plan made along the last
    design, and else those that waited, with each that a decomposer who didn't know of it added."""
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
    """What rn asked before this version comes first, as the user has waited on it the longest."""
    awaited = [{"question": each} for each in steering.get("awaited", [])]
    return [*awaited, *steering.get("design", {}).get("open", [])]


def settled(steering: Steering, number: str, answer: str) -> Steering:
    """The design stands on the recommended answer, so another one is a new fact for the architect,
    which the orchestrator gives with the tasks that it breaks."""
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
    # The message would go on asking what they've answered.
    marked.pop("asks", None)
    decided = f"The user's, asked {question!r}: {answer}"
    marked["decisions"] = [*marked["decisions"], decided]
    # Only a plan frees a task from a need that no other task meets.
    if any("task" not in need for each in marked["tasks"] for need in each.get("needs", [])):
        marked["facts"] = [*marked.get("facts", []), decided]
    return marked


def stands(steering: Steering) -> bool:
    """In the inspection of a work that an older rn planned with no design, what's made stands, and
    a mend goes by it."""
    return "design" in steering or steering["flow"].get("at") == "inspection"


def is_due(steering: Steering) -> bool:
    if "purpose" not in steering or "architect" in running.ids(steering):
        return False
    return is_open(steering) or ("facts" in steering and not stands(steering))


def broken(steering: Steering) -> Collection[str]:
    return set(steering.get("redesign", {}).get("broken", []))
